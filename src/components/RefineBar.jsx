import { useState } from 'react'

export default function RefineBar({ status, onRefine }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim() || status === 'loading') return
    onRefine(text.trim())
    setText('')
  }

  return (
    <form className="refine-bar" onSubmit={handleSubmit}>
      <span className="eyebrow">Amend the trip</span>
      <div className="refine-bar__row">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='e.g. "make day 2 more relaxed" or "add a vegetarian food stop"'
          disabled={status === 'loading'}
        />
        <button type="submit" className="btn btn--primary" disabled={status === 'loading' || !text.trim()}>
          {status === 'loading' ? 'Applying…' : 'Apply'}
        </button>
      </div>
    </form>
  )
}
