import { useState } from 'react'
import { mapsSearchUrl } from '../lib/mapsLink'

/**
 * A single activity, collapsed to its title by default. Expanding it reveals
 * a short description and a Google Maps link for that place. Reused in both
 * the full-trip overview (read-only) and the single-day view (checkbox +
 * visited state), controlled via `showCheckbox`.
 */
export default function ActivityCard({ activity, destination, showCheckbox = false, onToggleVisited, onEdit }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <li className="activity-card">
      <div className="activity-card__row">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={activity.visited}
            onChange={onToggleVisited}
            aria-label={`Mark ${activity.title} as visited`}
          />
        )}

        <button
          type="button"
          className="activity-card__title-btn"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          <span className={activity.visited ? 'is-visited' : ''}>{activity.title}</span>
          {activity.time && <small className="activity-card__time">{activity.time}</small>}
        </button>

        <span className="activity-card__chevron" aria-hidden="true">
          {expanded ? '−' : '+'}
        </span>
      </div>

      {expanded && (
        <div className="activity-card__details">
          <p>{activity.description || 'No details yet — edit this activity to add some.'}</p>
          <div className="activity-card__links">
            <a
              href={mapsSearchUrl(activity.title, destination)}
              target="_blank"
              rel="noopener noreferrer"
              className="link-btn"
            >
              📍 View on Google Maps ↗
            </a>
            {onEdit && (
              <button type="button" className="link-btn" onClick={onEdit}>
                Edit
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}
