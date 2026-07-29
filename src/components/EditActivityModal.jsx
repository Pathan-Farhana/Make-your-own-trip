import { useState } from 'react'

export default function EditActivityModal({ activity, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(activity.title)
  const [description, setDescription] = useState(activity.description)
  const [time, setTime] = useState(activity.time)

  function handleSave(e) {
    e.preventDefault()
    onSave({ ...activity, title, description, time })
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit activity">
      <form className="ticket-modal" onSubmit={handleSave}>
        <div className="ticket-modal__header">
          <span className="eyebrow">Amend stop</span>
          <h3>Edit activity</h3>
        </div>

        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </label>

        <label className="field">
          <span>Time</span>
          <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="e.g. 10:00 AM" />
        </label>

        <div className="ticket-modal__actions">
          <button type="submit" className="btn btn--primary">
            Save changes
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--text-danger"
            onClick={() => onDelete(activity.id)}
          >
            Remove stop
          </button>
        </div>
      </form>
    </div>
  )
}
