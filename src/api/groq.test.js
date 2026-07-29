import { describe, it, expect } from 'vitest'
import { extractJson } from './groq'

describe('extractJson', () => {
  it('parses clean raw JSON', () => {
    const result = extractJson('{"title": "Trip", "days": []}')
    expect(result).toEqual({ title: 'Trip', days: [] })
  })

  it('strips markdown code fences the model adds despite instructions', () => {
    const raw = '```json\n{"title": "Trip", "days": []}\n```'
    const result = extractJson(raw)
    expect(result).toEqual({ title: 'Trip', days: [] })
  })

  it('extracts JSON even with commentary before and after it', () => {
    const raw = 'Sure, here is the itinerary:\n{"title": "Trip", "days": []}\nHope that helps!'
    const result = extractJson(raw)
    expect(result).toEqual({ title: 'Trip', days: [] })
  })

  it('throws a clear error when no JSON object is present', () => {
    expect(() => extractJson('Sorry, I cannot help with that.')).toThrow(/No JSON object found/)
  })

  it('throws when the braces are present but the content between them is invalid JSON', () => {
    expect(() => extractJson('{title: Trip, not valid}')).toThrow()
  })
})
