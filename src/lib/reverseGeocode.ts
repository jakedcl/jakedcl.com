export const PHOTO_LOCATION_FALLBACK = 'Photo location'

const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'
const SESSION_CACHE_KEY = 'jakedcl.reverseGeocode.v1'

export type ReverseGeocodePayload = {
  city?: string
  locality?: string
  principalSubdivision?: string
  principalSubdivisionCode?: string
  countryName?: string
  countryCode?: string
}

const memoryCache = new Map<string, string | null>()
const inflight = new Map<string, Promise<string | null>>()

export function roundCoordinateKey(lat: number, lng: number): string {
  return `${lat.toFixed(3)},${lng.toFixed(3)}`
}

function subdivisionAbbrev(code: string | undefined): string | undefined {
  if (!code) return undefined
  const parts = code.split('-')
  if (parts.length !== 2) return undefined
  if (parts[0] === 'US' || parts[0] === 'CA') return parts[1]
  return undefined
}

function normalizeName(value: string | undefined): string {
  return value?.trim() ?? ''
}

/** Builds a concise place label from BigDataCloud reverse-geocode fields. */
export function formatPlaceLabel(data: ReverseGeocodePayload): string | null {
  const locality = normalizeName(data.locality)
  const city = normalizeName(data.city)
  const subdivision = normalizeName(data.principalSubdivision)
  const countryName = normalizeName(data.countryName)
  const countryCode = normalizeName(data.countryCode).toUpperCase()

  let place = ''
  if (locality && city && locality.toLowerCase() !== city.toLowerCase()) {
    place = locality
  } else if (locality) {
    place = locality
  } else if (city) {
    place = city
  } else if (subdivision) {
    place = subdivision
  } else if (countryName) {
    place = countryName
  }

  if (!place) return null

  const stateAbbr = subdivisionAbbrev(data.principalSubdivisionCode)
  if (stateAbbr && (countryCode === 'US' || countryCode === 'CA')) {
    return `${place}, ${stateAbbr}`
  }

  if (countryName && countryCode !== 'US' && countryCode !== 'CA') {
    if (place.toLowerCase() === countryName.toLowerCase()) return place
    return `${place}, ${countryName}`
  }

  if (countryName && (countryCode === 'US' || countryCode === 'CA') && !stateAbbr) {
    return place
  }

  return place
}

function readSessionCache(): Record<string, string | null> {
  if (typeof sessionStorage === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed as Record<string, string | null>
  } catch {
    return {}
  }
}

function writeSessionEntry(key: string, value: string | null) {
  if (typeof sessionStorage === 'undefined') return
  try {
    const cache = readSessionCache()
    cache[key] = value
    sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // ignore quota / private mode
  }
}

function cacheGet(key: string): string | null | undefined {
  if (memoryCache.has(key)) return memoryCache.get(key)
  const session = readSessionCache()
  if (Object.prototype.hasOwnProperty.call(session, key)) {
    const value = session[key]
    memoryCache.set(key, value)
    return value
  }
  return undefined
}

function cacheSet(key: string, value: string | null) {
  memoryCache.set(key, value)
  writeSessionEntry(key, value)
}

async function requestPlaceLabel(lat: number, lng: number): Promise<string | null> {
  const url = new URL(REVERSE_GEOCODE_URL)
  url.searchParams.set('latitude', String(lat))
  url.searchParams.set('longitude', String(lng))
  url.searchParams.set('localityLanguage', 'en')

  const response = await fetch(url)
  if (!response.ok) return null

  const data = (await response.json()) as ReverseGeocodePayload
  return formatPlaceLabel(data)
}

/**
 * Resolves a privacy-friendly place name for coordinates. Returns null when lookup fails.
 * Results are cached in memory and sessionStorage (keyed to ~110m).
 */
export async function reverseGeocodePlaceLabel(lat: number, lng: number): Promise<string | null> {
  const key = roundCoordinateKey(lat, lng)
  const cached = cacheGet(key)
  if (cached !== undefined) return cached

  const pending = inflight.get(key)
  if (pending) return pending

  const [roundedLat, roundedLng] = key.split(',').map(Number)
  const task = requestPlaceLabel(roundedLat, roundedLng)
    .then((label) => {
      cacheSet(key, label)
      return label
    })
    .catch(() => {
      cacheSet(key, null)
      return null
    })
    .finally(() => {
      inflight.delete(key)
    })

  inflight.set(key, task)
  return task
}

/** @internal test helper */
export function clearReverseGeocodeCacheForTests() {
  memoryCache.clear()
  inflight.clear()
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_CACHE_KEY)
    } catch {
      // ignore
    }
  }
}