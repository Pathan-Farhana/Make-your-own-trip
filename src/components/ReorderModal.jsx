import { useState } from 'react'

export default function ReorderModal({ activities, onSave, onCancel }) {
  const [order, setOrder] = useState(activities)
  const [dragIndex, setDragIndex] = useState(null)

  function handleDragStart(index) {
    setDragIndex(index)
  }

  function handleDragOver(e, index) {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return
    const next = [...order]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(index, 0, moved)
    setDragIndex(index)
    setOrder(next)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Reorder activities">
      <div className="ticket-modal">
        <div className="ticket-modal__header">
          <span className="eyebrow">Resequence the day</span>
          <h3>Reorder activities</h3>
        </div>

        <ul className="reorder-list">
          {order.map((a, i) => (
            <li
              key={a.id}
              className="reorder-list__item"
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={(e) => handleDragOver(e, i)}
              onDragEnd={() => setDragIndex(null)}
            >
              <span className="reorder-list__handle" aria-hidden="true">
                ⠿
              </span>
              <span className="reorder-list__title">{a.title}</span>
            </li>
          ))}
        </ul>

        <div className="ticket-modal__actions">
          <button className="btn btn--primary" onClick={() => onSave(order)}>
            Save order
          </button>
          <button className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
