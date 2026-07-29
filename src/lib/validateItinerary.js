import { z } from 'zod'

const ActivitySchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  description: z.string().trim().default(''),
  time: z.string().trim().default(''),
})

const DaySchema = z.object({
  day: z.number().int().positive(),
  title: z.string().trim().min(1, 'title is required'),
  activities: z.array(ActivitySchema).default([]),
})

export const ItinerarySchema = z.object({
  title: z.string().trim().min(1).default('Your Trip'),
  destination: z.string().trim().default(''),
  durationLabel: z.string().trim().default(''),
  highlights: z.array(z.string()).default([]),
  days: z.array(DaySchema).min(1, 'itinerary must have at least one day'),
})

/**
 * Validates a raw parsed object against the itinerary schema.
 * Returns { valid: true, data } on success, or
 * { valid: false, errors: string[] } on failure, where each error is a
 * human + model readable "path: message" string suitable for feeding back
 * into a repair prompt.
 */
export function validateItinerary(raw) {
  const result = ItinerarySchema.safeParse(raw)
  if (result.success) {
    return { valid: true, data: result.data, errors: [] }
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join('.') || '(root)'
    return `${path}: ${issue.message}`
  })
  return { valid: false, data: null, errors }
}
