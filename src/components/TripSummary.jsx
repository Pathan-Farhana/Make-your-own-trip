export default function TripSummary({ itinerary, onSave, onStartOver }) {
  const allActivities = itinerary.days.flatMap((d) => d.activities)
  const visited = allActivities.filter((a) => a.visited).length
  const pending = allActivities.length - visited

  return (
    <div className="stub-card summary-card">
      <div className="stub-card__perf" aria-hidden="true" />
      <div className="stub-card__body">
        <span className="eyebrow">Trip summary</span>
        <h2 className="stub-card__title">{itinerary.title}</h2>
        {itinerary.destination && <p className="summary-card__destination">{itinerary.destination}</p>}

        <p className="summary-card__duration">{itinerary.durationLabel}</p>

        {itinerary.highlights.length > 0 && (
          <p className="summary-card__highlights">
            <strong>Highlights:</strong> {itinerary.highlights.join(', ')}
          </p>
        )}

        <div className="summary-stamps">
          <div className="stamp">
            <span className="stamp__value">{allActivities.length}</span>
            <span className="stamp__label">Total stops</span>
          </div>
          <div className="stamp stamp--teal">
            <span className="stamp__value">{visited}</span>
            <span className="stamp__label">Visited</span>
          </div>
          <div className="stamp stamp--coral">
            <span className="stamp__value">{pending}</span>
            <span className="stamp__label">Pending</span>
          </div>
        </div>

        <div className="ticket-modal__actions">
          <button className="btn btn--primary" onClick={onSave}>
            Save itinerary
          </button>
          <button className="btn btn--ghost" onClick={onStartOver}>
            Start over
          </button>
        </div>
      </div>
    </div>
  )
}
