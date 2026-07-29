import { validateItinerary } from '../lib/validateItinerary'

// Requests go through our own /api/groq endpoint (a Vercel Edge Function in
// production, a matching dev-server middleware locally — see vite.config.js
// and api/groq.js). The Groq API key lives only on the server; the browser
// never sees it.
const PROXY_URL = '/api/groq'
const MODEL = import.meta.env.VITE_GROQ_MODEL || 'llama-3.3-70b-versatile'
const MAX_REPAIR_ATTEMPTS = 2 // total tries = 1 initial + this many repairs

const SCHEMA_DESCRIPTION = `{
  "title": "string, e.g. Tokyo Adventure",
  "destination": "string, e.g. Tokyo, Japan",
  "durationLabel": "string, e.g. 5 Days in Tokyo",
  "highlights": ["short phrase", "..."],
  "days": [
    {
      "day": 1,
      "title": "string, e.g. Arrival & Asakusa",
      "activities": [
        { "title": "string", "description": "one sentence", "time": "e.g. 10:00 AM" }
      ]
    }
  ]
}`

const SYSTEM_PROMPT = `You are a travel itinerary planner. The user will describe a trip in free-form text.
Turn it into a structured, day-by-day itinerary.

Respond with ONLY raw JSON (no markdown fences, no commentary) matching exactly this shape:

${SCHEMA_DESCRIPTION}

Rules:
- Infer a sensible trip length from the text (default to 3 days if not specified).
- 2-4 activities per day.
- Keep activity titles short (2-6 words).
- Keep descriptions to one short sentence.
- "day" must be a positive integer, starting at 1, one per day, in order.
- Only output valid JSON. Nothing else.`

const REFINE_SYSTEM_PROMPT = `You are a travel itinerary editor. You will be given the CURRENT itinerary as JSON
and an instruction describing how to change it. Apply the instruction and return the
FULL updated itinerary as JSON in exactly the same shape:

${SCHEMA_DESCRIPTION}

Rules:
- Keep everything the instruction doesn't mention unchanged.
- Preserve "day" numbers in order starting at 1 unless the instruction changes the number of days.
- Only output valid JSON. Nothing else, no markdown fences.`

/** Extracts a JSON object from raw model text, tolerating markdown fences. */
export function extractJson(text) {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1) {
    throw new Error('No JSON object found in model response')
  }
  return JSON.parse(cleaned.slice(start, end + 1))
}

/**
 * Calls Groq's chat completions endpoint. If `onToken` is provided, streams
 * the response and reports incremental text chunks as they arrive (useful
 * for a live "generating…" preview); otherwise waits for the full reply.
 * Always returns the full response text once complete.
 */
async function callGroq(messages, { onToken } = {}) {
  const stream = typeof onToken === 'function'

  const response = await fetch(PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.6,
      max_tokens: 2000,
      response_format: { type: 'json_object' },
      stream,
      messages,
    }),
  })

  if (!response.ok) {
    const errBody = await response.text().catch(() => '')
    let friendly = `Request failed (${response.status})`
    if (response.status === 500) friendly = 'Server is missing its Groq API key — check deployment env vars.'
    else if (response.status === 401) friendly = 'Groq rejected the API key (401). Check GROQ_API_KEY.'
    else if (response.status === 429) friendly = 'Rate limited by Groq (429). Wait a moment and try again.'
    else if (response.status >= 500) friendly = 'Groq is having issues right now. Try again shortly.'
    throw new Error(`${friendly}${errBody ? ` — ${errBody.slice(0, 200)}` : ''}`)
  }

  if (!stream) {
    const data = await response.json()
    return data?.choices?.[0]?.message?.content ?? ''
  }

  // Manually parse the OpenAI-style SSE stream Groq returns.
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() // keep the last (possibly partial) line for next chunk

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload)
        const token = json?.choices?.[0]?.delta?.content
        if (token) {
          full += token
          onToken(token)
        }
      } catch {
        // Ignore partial/unparseable SSE fragments; they complete on the next chunk.
      }
    }
  }

  return full
}

/**
 * Runs a generate-or-refine conversation with validate → repair retries.
 * On each failure (bad JSON or failed schema validation) it appends the
 * model's own broken output plus a description of what's wrong and asks it
 * to correct itself, up to MAX_REPAIR_ATTEMPTS times, before giving up.
 */
async function runWithRepair(messages, { onToken } = {}) {
  let convo = [...messages]
  let lastRaw = ''
  let lastErrors = []

  for (let attempt = 0; attempt <= MAX_REPAIR_ATTEMPTS; attempt++) {
    const raw = await callGroq(convo, attempt === 0 ? { onToken } : {})
    lastRaw = raw

    let parsed
    try {
      parsed = extractJson(raw)
    } catch (err) {
      lastErrors = [`invalid JSON: ${err.message}`]
      convo = [
        ...convo,
        { role: 'assistant', content: raw },
        {
          role: 'user',
          content: `That was not valid JSON (${err.message}). Reply again with ONLY the corrected JSON object — no commentary, no markdown fences.`,
        },
      ]
      continue
    }

    const { valid, data, errors } = validateItinerary(parsed)
    if (valid) {
      return normalizeItinerary(data)
    }

    lastErrors = errors
    convo = [
      ...convo,
      { role: 'assistant', content: raw },
      {
        role: 'user',
        content: `That JSON failed schema validation:\n${errors.join('\n')}\nReply again with ONLY the corrected JSON object matching the schema exactly.`,
      },
    ]
  }

  const attempts = MAX_REPAIR_ATTEMPTS + 1
  throw new Error(
    `The model couldn't produce a valid itinerary after ${attempts} attempt${attempts === 1 ? '' : 's'}. ` +
      `Last issue: ${lastErrors[0] || 'unknown'}. Last raw output: ${lastRaw.slice(0, 160)}${lastRaw.length > 160 ? '…' : ''}`
  )
}

/** Generates a fresh itinerary from a free-form trip description. */
export async function generateItinerary(userText, { onToken } = {}) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userText },
  ]
  return runWithRepair(messages, { onToken })
}

/** Applies a follow-up instruction to an existing itinerary (e.g. "make day 2 more relaxed"). */
export async function refineItinerary(currentItinerary, instruction, { onToken } = {}) {
  const messages = [
    { role: 'system', content: REFINE_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `CURRENT ITINERARY:\n${JSON.stringify(toPlainItinerary(currentItinerary))}\n\nINSTRUCTION:\n${instruction}`,
    },
  ]
  return runWithRepair(messages, { onToken })
}

let idCounter = 1
function nextId() {
  return `act-${idCounter++}`
}

/** Strips internal-only fields (ids, visited) before sending an itinerary back to the model. */
function toPlainItinerary(itinerary) {
  return {
    title: itinerary.title,
    destination: itinerary.destination,
    durationLabel: itinerary.durationLabel,
    highlights: itinerary.highlights,
    days: itinerary.days.map((d) => ({
      day: d.day,
      title: d.title,
      activities: d.activities.map((a) => ({
        title: a.title,
        description: a.description,
        time: a.time,
      })),
    })),
  }
}

/** Converts a schema-validated itinerary into the shape the UI works with (adds stable ids/visited flags). */
function normalizeItinerary(data) {
  return {
    title: data.title,
    destination: data.destination,
    durationLabel: data.durationLabel || `${data.days.length} Day${data.days.length === 1 ? '' : 's'} Trip`,
    highlights: data.highlights,
    days: data.days.map((d) => ({
      day: d.day,
      title: d.title,
      activities: d.activities.map((a) => ({
        id: nextId(),
        title: a.title,
        description: a.description,
        time: a.time,
        visited: false,
      })),
    })),
  }
}
