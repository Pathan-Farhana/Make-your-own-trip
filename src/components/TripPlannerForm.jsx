import { useState } from 'react'

const PLACEHOLDER =
  'Planning a 5-day trip to Tokyo. We want to see historic sites, explore Shibuya, visit temples, and try local food.'

export default function TripPlannerForm({ status, errorMessage, streamPreview, onGenerate }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim() || status === 'loading') return
    onGenerate(text.trim())
  }

  return (
    <div className="stub-card planner-card">
      <div className="stub-card__perf" aria-hidden="true" />
      <div className="stub-card__body">
        <span className="eyebrow">Departure form</span>
        <h1 className="stub-card__title">Describe your trip</h1>

        <form onSubmit={handleSubmit}>
          <textarea
            className="planner-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={PLACEHOLDER}
            rows={5}
          />

          <button type="submit" className="btn btn--primary btn--block" disabled={status === 'loading'}>
            {status === 'loading' ? 'Generating…' : 'Generate itinerary'}
          </button>
        </form>

        {status === 'loading' && (
          <>
            <p className="planner-status planner-status--loading">
              <span className="spinner" aria-hidden="true" />
              Charting your route…
            </p>
            {streamPreview && (
              <pre className="stream-preview" aria-live="polite">
                {streamPreview}
              </pre>
            )}
          </>
        )}

        {status === 'error' && (
          <div className="planner-status planner-status--error">
            <p>{errorMessage || 'Failed to generate. Please try again.'}</p>
            <button className="btn btn--ghost" onClick={() => onGenerate(text.trim())}>
              Retry
            </button>
          </div>
        )}

        {status === 'idle' && (
          <p className="planner-status planner-status--hint">
            Tip: mention the destination, trip length, and what you want to do.
          </p>
        )}
      </div>
    </div>
  )
}
