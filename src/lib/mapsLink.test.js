import { describe, it, expect } from 'vitest'
import { mapsSearchUrl } from './mapsLink'

describe('mapsSearchUrl', () => {
  it('builds a query combining place and destination', () => {
    const url = mapsSearchUrl('Senso-ji Temple', 'Tokyo, Japan')
    expect(url).toBe('https://www.google.com/maps/search/?api=1&query=Senso-ji%20Temple%2C%20Tokyo%2C%20Japan')
  })

  it('falls back to just the place name when destination is missing', () => {
    const url = mapsSearchUrl('Senso-ji Temple', '')
    expect(url).toBe('https://www.google.com/maps/search/?api=1&query=Senso-ji%20Temple')
  })

  it('encodes special characters safely', () => {
    const url = mapsSearchUrl('Café & Bar', 'Paris')
    expect(url).toContain(encodeURIComponent('Café & Bar, Paris'))
  })
})
