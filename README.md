# Waypoint — AI Trip Planner

A React + Vite app that takes a free-form trip description, sends it to an LLM
(via the Groq API), and turns the result into an interactive day-by-day
itinerary tool: expandable activity cards with Google Maps links, edit
activities, check them off, reorder a day by drag-and-drop, refine the whole
trip with a follow-up instruction, undo/redo, and a trip summary.

## Run it locally

```bash
npm install
cp .env.example .env   # then paste your real Groq key into .env
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`). The dev
server has a built-in proxy (see `vite.config.js`) that mirrors the
production Edge Function, so the app works locally with no extra tooling —
the key stays server-side even in dev.

## Deploying (Vercel)

This app is set up to deploy to [Vercel](https://vercel.com) as-is: Vite apps
and the `/api` folder (serverless/edge functions) are auto-detected.

```bash
npm i -g vercel   # if you don't have it
vercel
```

Then, **before or right after your first deploy**, set the real environment
variable in the Vercel dashboard (Project → Settings → Environment
Variables) or via the CLI:

```bash
vercel env add GROQ_API_KEY
```

Paste your Groq key when prompted (do **not** prefix it with `VITE_` — that
would ship it to the browser). Redeploy after adding it if you set it after
the first deploy. `VITE_GROQ_MODEL` is optional and safe to set either way.

> **Rotate your key before deploying.** Any key that's been shared in a chat
> or committed to a file should be treated as compromised. Generate a fresh
> key in your Groq console and use that one for the deployed env var.

## How it works

1. `TripPlannerForm` collects free text (e.g. "5-day trip to Tokyo, temples,
   Shibuya, local food") and streams the model's raw output into a live
   preview while it generates.
2. The browser calls **our own `/api/groq` endpoint** — never Groq directly.
   - In production, `api/groq.js` is a Vercel Edge Function that holds
     `GROQ_API_KEY` server-side and proxies the request/response (including
     the streamed body) to Groq.
   - Locally, a Vite dev-server middleware in `vite.config.js` does the exact
     same thing, so the key never touches client-side code in either
     environment.
3. Every response is run through `src/lib/validateItinerary.js`, a Zod
   schema. If the model's JSON is malformed **or** fails schema validation,
   `runWithRepair()` in `src/api/groq.js` feeds the exact parse/validation
   errors back to the model and asks it to correct itself, up to 2 retries,
   before surfacing a clear error.
4. `src/hooks/useItinerary.js` owns all itinerary state as a reducer: every
   edit, delete, add, reorder, refine, or regenerate is a tracked mutation
   with full **undo/redo**, and the current trip is persisted to
   `sessionStorage` — an accidental refresh mid-session keeps your progress,
   but opening the link fresh (new tab, new visit, or someone else opening
   it) always lands on the blank input page, never a stale trip.
5. `App.jsx` wires state to the UI, wrapped in an `ErrorBoundary` so a
   rendering bug shows a recoverable "start over" screen instead of a blank
   page:
   - `ItineraryOverview` — every day at a glance
   - `DayView` — one day at a time, with checkboxes, add/edit/reorder
   - `ActivityCard` — shared, expandable per-activity card: tap to reveal a
     short description and a **Google Maps** link built from the activity
     title + destination
   - `RefineBar` — follow-up natural-language edits ("make day 2 more
     relaxed") applied to the existing itinerary via `refineItinerary()`,
     which goes through the same validate → repair loop as generation
   - `EditActivityModal` / `ReorderModal` — small focused editors
   - `TripSummary` — highlights + visited/pending counts
   - `Toast` — ephemeral confirmation for saves/edits/undo/redo

## Tests

```bash
npm test
```

Covers the schema validator (valid input, missing fields, wrong types, empty
day list), the JSON-extraction helper (fenced/unfenced/commentary-wrapped
model output, malformed JSON), and the `useItinerary` reducer (mutations,
undo/redo, reset, persistence).

## Model

Defaults to `llama-3.3-70b-versatile` (set via `VITE_GROQ_MODEL`). Swap it for
any chat model in your Groq account if you'd prefer something else.

