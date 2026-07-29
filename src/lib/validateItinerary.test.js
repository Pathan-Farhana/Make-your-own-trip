import { describe, it, expect } from 'vitest'
import { validateItinerary } from './validateItinerary'

describe('validateItinerary', () => {
  it('accepts a well-formed itinerary', () => {
    const result = validateItinerary({
      title: 'Tokyo Adventure',
      destination: 'Tokyo, Japan',
      durationLabel: '5 Days in Tokyo',
      highlights: ['Temples', 'Shibuya'],
      days: [
        {
          day: 1,
          title: 'Arrival & Asakusa',
          activities: [{ title: 'Visit Senso-ji Temple', description: 'A historic temple.', time: '10:00 AM' }],
        },
      ],
    })
    expect(result.valid).toBe(true)
    expect(result.data.days).toHaveLength(1)
    expect(result.data.days[0].activities[0].title).toBe('Visit Senso-ji Temple')
  })

  it('fills in sensible defaults for optional fields', () => {
    const result = validateItinerary({
      days: [{ day: 1, title: 'Day one', activities: [{ title: 'Do a thing' }] }],
    })
    expect(result.valid).toBe(true)
    expect(result.data.title).toBe('Your Trip')
    expect(result.data.highlights).toEqual([])
    expect(result.data.days[0].activities[0].description).toBe('')
  })

  it('rejects an itinerary with zero days', () => {
    const result = validateItinerary({ title: 'Empty trip', days: [] })
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('rejects an activity missing a title', () => {
    const result = validateItinerary({
      days: [{ day: 1, title: 'Day one', activities: [{ description: 'no title here' }] }],
    })
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.includes('title'))).toBe(true)
  })

  it('rejects a non-integer or negative day number', () => {
    const result = validateItinerary({
      days: [{ day: -1, title: 'Bad day', activities: [] }],
    })
    expect(result.valid).toBe(false)
  })

  it('rejects completely malformed input (wrong top-level type)', () => {
    const result = validateItinerary('this is not even an object')
    expect(result.valid).toBe(false)
    expect(result.data).toBeNull()
  })
})
