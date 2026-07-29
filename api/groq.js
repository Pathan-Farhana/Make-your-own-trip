// Vercel Edge Function — deployed automatically at /api/groq.
// Keeps the Groq API key server-side: the browser only ever talks to this
// endpoint, never to api.groq.com directly, so the key never ships in the
// client bundle.
export const config = { runtime: 'edge' }

export default async function handler(request) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'Server is missing GROQ_API_KEY. Set it in your Vercel project env vars.' }),
      { status: 500 }
    )
  }

  const body = await request.text()

  const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body,
  })

  // Pass the response straight through, including streamed SSE bodies.
  return new Response(groqResponse.body, {
    status: groqResponse.status,
    headers: {
      'Content-Type': groqResponse.headers.get('content-type') || 'application/json',
    },
  })
}
