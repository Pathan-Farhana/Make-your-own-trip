import { describe, it, expect, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useItinerary } from './useItinerary'

const sampleItinerary = {
  title: 'Test Trip',
  destination: 'Nowhere',
  durationLabel: '1 Day',
  highlights: [],
  days: [
    {
      day: 1,
      title: 'Day one',
      activities: [
        { id: 'a1', title: 'First stop', description: '', time: '', visited: false },
        { id: 'a2', title: 'Second stop', description: '', time: '', visited: false },
      ],
    },
  ],
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('useItinerary', () => {
  it('starts with no itinerary', () => {
    const { result } = renderHook(() => useItinerary())
    expect(result.current.itinerary).toBeNull()
    expect(result.current.canUndo).toBe(false)
  })

  it('sets an itinerary and persists it to sessionStorage', () => {
    const { result } = renderHook(() => useItinerary())
    act(() => result.current.setItinerary(sampleItinerary))
    expect(result.current.itinerary.title).toBe('Test Trip')
    expect(JSON.parse(sessionStorage.getItem('waypoint:itinerary')).title).toBe('Test Trip')
  })

  it('toggles an activity visited flag', () => {
    const { result } = renderHook(() => useItinerary())
    act(() => result.current.setItinerary(sampleItinerary))
    act(() => result.current.toggleVisited(1, 'a1'))
    const activity = result.current.itinerary.days[0].activities.find((a) => a.id === 'a1')
    expect(activity.visited).toBe(true)
  })

  it('deletes an activity', () => {
    const { result } = renderHook(() => useItinerary())
    act(() => result.current.setItinerary(sampleItinerary))
    act(() => result.current.deleteActivity(1, 'a2'))
    expect(result.current.itinerary.days[0].activities).toHaveLength(1)
  })

  it('supports undo and redo across a mutation', () => {
    const { result } = renderHook(() => useItinerary())
    act(() => result.current.setItinerary(sampleItinerary))
    act(() => result.current.toggleVisited(1, 'a1'))
    expect(result.current.itinerary.days[0].activities[0].visited).toBe(true)
    expect(result.current.canUndo).toBe(true)

    act(() => result.current.undo())
    expect(result.current.itinerary.days[0].activities[0].visited).toBe(false)
    expect(result.current.canRedo).toBe(true)

    act(() => result.current.redo())
    expect(result.current.itinerary.days[0].activities[0].visited).toBe(true)
  })

  it('reset clears the itinerary and history', () => {
    const { result } = renderHook(() => useItinerary())
    act(() => result.current.setItinerary(sampleItinerary))
    act(() => result.current.toggleVisited(1, 'a1'))
    act(() => result.current.reset())
    expect(result.current.itinerary).toBeNull()
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
  })
})
