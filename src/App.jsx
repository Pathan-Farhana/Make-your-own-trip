import { useCallback, useRef, useState } from 'react'
import './App.css'
import { generateItinerary, refineItinerary } from './api/groq'
import { useItinerary } from './hooks/useItinerary'
import TripPlannerForm from './components/TripPlannerForm'
import ItineraryOverview from './components/ItineraryOverview'
import DayView from './components/DayView'
import EditActivityModal from './components/EditActivityModal'
import ReorderModal from './components/ReorderModal'
import TripSummary from './components/TripSummary'
import RefineBar from './components/RefineBar'
import Toast from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'

export default function App() {
  const {
    itinerary,
    setItinerary,
    toggleVisited,
    saveActivity,
    deleteActivity,
    addActivity,
    reorderDay,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
  } = useItinerary()

  const [status, setStatus] = useState('idle') // idle | loading | error
  const [errorMessage, setErrorMessage] = useState('')
  const [streamPreview, setStreamPreview] = useState('')
  const [openDay, setOpenDay] = useState(itinerary?.days[0]?.day ?? null)
  const [editing, setEditing] = useState(null) // { day, activity } or null
  const [reorderingDay, setReorderingDay] = useState(null)
  const [toast, setToast] = useState(null) // { message, tone }
  const toastTimer = useRef(null)

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2800)
  }, [])

  async function handleGenerate(text) {
    setStatus('loading')
    setErrorMessage('')
    setStreamPreview('')
    try {
      const result = await generateItinerary(text, {
        onToken: (chunk) => setStreamPreview((prev) => prev + chunk),
      })
      setItinerary(result)
      setOpenDay(result.days[0]?.day ?? null)
      setStatus('idle')
      setStreamPreview('')
    } catch (err) {
      setStatus('error')
      setErrorMessage(err.message || 'Something went wrong.')
    }
  }

  async function handleRefine(instruction) {
    setStatus('loading')
    setErrorMessage('')
    try {
      const result = await refineItinerary(itinerary, instruction)
      setItinerary(result)
      if (!result.days.some((d) => d.day === openDay)) {
        setOpenDay(result.days[0]?.day ?? null)
      }
      setStatus('idle')
      showToast('Itinerary updated.', 'success')
    } catch (err) {
      setStatus('error')
      setErrorMessage(err.message || 'Could not apply that change.')
      showToast('Refinement failed — see error below.', 'error')
    }
  }

  function handleSaveActivity(updatedActivity) {
    saveActivity(editing.day, updatedActivity)
    setEditing(null)
    showToast('Activity saved.', 'success')
  }

  function handleDeleteActivity(activityId) {
    deleteActivity(editing.day, activityId)
    setEditing(null)
    showToast('Activity removed.', 'info')
  }

  function handleAddActivity(dayNumber) {
    const newActivity = {
      id: `act-new-${Date.now()}`,
      title: 'New activity',
      description: '',
      time: '',
      visited: false,
    }
    addActivity(dayNumber, newActivity)
    setEditing({ day: dayNumber, activity: newActivity })
  }

  function handleReorderSave(dayNumber, orderedActivities) {
    reorderDay(dayNumber, orderedActivities)
    setReorderingDay(null)
    showToast('Order saved.', 'success')
  }

  function handlePrevDay() {
    const idx = itinerary.days.findIndex((d) => d.day === openDay)
    if (idx > 0) setOpenDay(itinerary.days[idx - 1].day)
  }

  function handleNextDay() {
    const idx = itinerary.days.findIndex((d) => d.day === openDay)
    if (idx < itinerary.days.length - 1) setOpenDay(itinerary.days[idx + 1].day)
  }

  function handleStartOver() {
    reset()
    setOpenDay(null)
    setStatus('idle')
    setErrorMessage('')
    setStreamPreview('')
  }

  function handleUndo() {
    undo()
    showToast('Undone.', 'info')
  }

  function handleRedo() {
    redo()
    showToast('Redone.', 'info')
  }

  const currentDayActivities =
    reorderingDay != null ? itinerary.days.find((d) => d.day === reorderingDay)?.activities ?? [] : []

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-header__mark">✈</span>
        <div>
          <h1>Waypoint</h1>
          <p>Describe a trip. Get a working itinerary.</p>
        </div>
        {itinerary && (
          <div className="app-header__history">
            <button className="btn btn--ghost" onClick={handleUndo} disabled={!canUndo}>
              ↶ Undo
            </button>
            <button className="btn btn--ghost" onClick={handleRedo} disabled={!canRedo}>
              ↷ Redo
            </button>
          </div>
        )}
      </header>

      <ErrorBoundary onReset={handleStartOver}>
        <main className="app-grid">
          <TripPlannerForm
            status={status}
            errorMessage={errorMessage}
            streamPreview={streamPreview}
            onGenerate={handleGenerate}
          />

          {itinerary && (
            <>
              <div className="stub-card">
                <div className="stub-card__perf" aria-hidden="true" />
                <div className="stub-card__body">
                  <RefineBar status={status} onRefine={handleRefine} />
                </div>
              </div>

              <ItineraryOverview
                itinerary={itinerary}
                onSelectDay={setOpenDay}
                onEditActivity={(day, activity) => setEditing({ day, activity })}
              />

              {openDay != null && (
                <DayView
                  itinerary={itinerary}
                  currentDay={openDay}
                  onToggleVisited={toggleVisited}
                  onEditActivity={(day, activity) => setEditing({ day, activity })}
                  onAddActivity={handleAddActivity}
                  onReorder={setReorderingDay}
                  onPrevDay={handlePrevDay}
                  onNextDay={handleNextDay}
                  onClose={() => setOpenDay(null)}
                />
              )}

              <TripSummary itinerary={itinerary} onSave={() => showToast('Saved to this browser.', 'success')} onStartOver={handleStartOver} />
            </>
          )}
        </main>
      </ErrorBoundary>

      {editing && (
        <EditActivityModal
          activity={editing.activity}
          onSave={handleSaveActivity}
          onCancel={() => setEditing(null)}
          onDelete={handleDeleteActivity}
        />
      )}

      {reorderingDay != null && (
        <ReorderModal
          activities={currentDayActivities}
          onSave={(ordered) => handleReorderSave(reorderingDay, ordered)}
          onCancel={() => setReorderingDay(null)}
        />
      )}

      <Toast message={toast?.message} tone={toast?.tone} />
    </div>
  )
}
