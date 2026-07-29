import ActivityCard from './ActivityCard'

export default function DayView({
  itinerary,
  currentDay,
  onToggleVisited,
  onEditActivity,
  onAddActivity,
  onReorder,
  onPrevDay,
  onNextDay,
  onClose,
}) {
  const day = itinerary.days.find((d) => d.day === currentDay)
  if (!day) return null

  const dayIndex = itinerary.days.findIndex((d) => d.day === currentDay)
  const isFirst = dayIndex === 0
  const isLast = dayIndex === itinerary.days.length - 1

  return (
    <div className="stub-card">
      <div className="stub-card__perf" aria-hidden="true" />
      <div className="stub-card__body">
        <div className="day-view__header">
          <div>
            <span className="eyebrow">Boarding pass · Day {day.day}</span>
            <h2 className="stub-card__title">
              Day {day.day}: {day.title}
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close day view">
            ×
          </button>
        </div>

        <ul className="activity-list">
          {day.activities.map((a) => (
            <ActivityCard
              key={a.id}
              activity={a}
              destination={itinerary.destination}
              showCheckbox
              onToggleVisited={() => onToggleVisited(day.day, a.id)}
              onEdit={() => onEditActivity(day.day, a)}
            />
          ))}
          {day.activities.length === 0 && (
            <li className="activity-row activity-row--empty">No stops yet. Add one below.</li>
          )}
        </ul>

        <div className="day-view__actions">
          <button className="btn btn--outline" onClick={() => onAddActivity(day.day)}>
            + Add activity
          </button>
          <button className="btn btn--primary" onClick={() => onReorder(day.day)}>
            ⇄ Reorder
          </button>
        </div>

        <div className="day-view__nav">
          <button className="btn btn--ghost" onClick={onPrevDay} disabled={isFirst}>
            Previous day
          </button>
          <button className="btn btn--ghost" onClick={onNextDay} disabled={isLast}>
            Next day →
          </button>
        </div>
      </div>
    </div>
  )
}
