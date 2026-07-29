import { useEffect, useMemo, useReducer } from 'react'

const STORAGE_KEY = 'waypoint:itinerary'
const MAX_HISTORY = 20

const initialState = {
  itinerary: null,
  past: [],
  future: [],
}

function reducer(state, action) {
  switch (action.type) {
    case 'INIT_FROM_STORAGE':
      return { itinerary: action.payload, past: [], future: [] }

    case 'SET': {
      const past = state.itinerary ? [...state.past, state.itinerary].slice(-MAX_HISTORY) : state.past
      return { itinerary: action.payload, past, future: [] }
    }

    case 'MUTATE': {
      if (!state.itinerary) return state
      const nextItinerary = action.mutate(state.itinerary)
      const past = [...state.past, state.itinerary].slice(-MAX_HISTORY)
      return { itinerary: nextItinerary, past, future: [] }
    }

    case 'UNDO': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        itinerary: previous,
        past: state.past.slice(0, -1),
        future: [state.itinerary, ...state.future],
      }
    }

    case 'REDO': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return {
        itinerary: next,
        past: [...state.past, state.itinerary],
        future: rest,
      }
    }

    case 'RESET':
      return initialState

    default:
      return state
  }
}

function updateDayIn(itinerary, dayNumber, updater) {
  return {
    ...itinerary,
    days: itinerary.days.map((d) => (d.day === dayNumber ? updater(d) : d)),
  }
}

/**
 * Owns itinerary state so App.jsx only has to render. Handles:
 * - persistence to sessionStorage (survives an accidental refresh mid-session,
 *   but a fresh visit — new tab, new browser session, or someone else opening
 *   the link — always starts on the blank input page, never a stale trip)
 * - undo/redo across every mutation (edit, delete, add, reorder, refine, regenerate)
 */
export function useItinerary() {
  const [state, dispatch] = useReducer(reducer, initialState)

  // Load any trip saved earlier in *this* tab/session, if any.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY)
      if (stored) dispatch({ type: 'INIT_FROM_STORAGE', payload: JSON.parse(stored) })
    } catch {
      // Corrupt or missing storage — just start fresh.
    }
  }, [])

  // Persist on every change.
  useEffect(() => {
    try {
      if (state.itinerary) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state.itinerary))
      } else {
        sessionStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Storage may be unavailable (private browsing, quota); persistence is best-effort.
    }
  }, [state.itinerary])

  const actions = useMemo(
    () => ({
      setItinerary: (itinerary) => dispatch({ type: 'SET', payload: itinerary }),

      toggleVisited: (day, activityId) =>
        dispatch({
          type: 'MUTATE',
          mutate: (it) =>
            updateDayIn(it, day, (d) => ({
              ...d,
              activities: d.activities.map((a) =>
                a.id === activityId ? { ...a, visited: !a.visited } : a
              ),
            })),
        }),

      saveActivity: (day, activity) =>
        dispatch({
          type: 'MUTATE',
          mutate: (it) =>
            updateDayIn(it, day, (d) => ({
              ...d,
              activities: d.activities.map((a) => (a.id === activity.id ? activity : a)),
            })),
        }),

      deleteActivity: (day, activityId) =>
        dispatch({
          type: 'MUTATE',
          mutate: (it) =>
            updateDayIn(it, day, (d) => ({
              ...d,
              activities: d.activities.filter((a) => a.id !== activityId),
            })),
        }),

      addActivity: (day, activity) =>
        dispatch({
          type: 'MUTATE',
          mutate: (it) => updateDayIn(it, day, (d) => ({ ...d, activities: [...d.activities, activity] })),
        }),

      reorderDay: (day, activities) =>
        dispatch({
          type: 'MUTATE',
          mutate: (it) => updateDayIn(it, day, (d) => ({ ...d, activities })),
        }),

      undo: () => dispatch({ type: 'UNDO' }),
      redo: () => dispatch({ type: 'REDO' }),
      reset: () => dispatch({ type: 'RESET' }),
    }),
    []
  )

  return {
    itinerary: state.itinerary,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    ...actions,
  }
}
