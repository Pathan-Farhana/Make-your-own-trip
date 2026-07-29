import ActivityCard from './ActivityCard'

export default function ItineraryOverview({ itinerary, onSelectDay, onEditActivity }) {
  return (
    <div className="stub-card">
      <div className="stub-card__perf" aria-hidden="true" />
      <div className="stub-card__body">
        <span className="eyebrow">Trip itinerary</span>
        <h2 className="stub-card__title">{itinerary.title}</h2>

        <div className="day-block-list">
          {itinerary.days.map((d) => (
            <div className="day-block" key={d.day}>
              <button className="day-block__header" onClick={() => onSelectDay(d.day)}>
                <span className="day-block__badge">✈</span>
                <span>
                  Day {d.day}: {d.title}
                </span>
              </button>
              <ul className="day-block__list">
                {d.activities.map((a) => (
                  <ActivityCard
                    key={a.id}
                    activity={a}
                    destination={itinerary.destination}
                    onEdit={() => onEditActivity(d.day, a)}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
