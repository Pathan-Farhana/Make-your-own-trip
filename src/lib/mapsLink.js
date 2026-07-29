/**
 * Builds a Google Maps search URL for a place. No API key needed — this
 * uses Maps' public URL-based search API, which just opens the app/web UI
 * with a pre-filled query.
 */
export function mapsSearchUrl(placeName, destination) {
  const query = destination ? `${placeName}, ${destination}` : placeName
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
