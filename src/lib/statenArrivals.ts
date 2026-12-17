/** Shared helpers for the Staten Transit live-arrivals widget and API route. */

export const STATEN_TRANSIT_ALLOWED_ORIGIN = 'https://statentransit.dcldev.com'

/** Buses within this many minutes count as "arriving soon". */
export const STATEN_SOON_MINUTES_THRESHOLD = 90

const STOP_ID_RE = /^\d{5,7}$/

export function isValidStatenStopId(stopId: string): boolean {
  return STOP_ID_RE.test(stopId)
}

export function parseAllowedStatenDataUrl(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.origin !== STATEN_TRANSIT_ALLOWED_ORIGIN) return null
    return url.origin
  } catch {
    return null
  }
}

export type StatenOccupancy = {
  summary: string | null
  loadFactor: string | null
}

export type StatenArrival = {
  routeShortName: string
  destinationName: string
  minutesAway: number | null
  trackingState: string
  schedulePunctuality: string | null
  numberOfStopsAway: number | null
  proximityText: string | null
  occupancy: StatenOccupancy | null
  aimedArrivalTime: string | null
  expectedArrivalTime: string | null
}

export type StatenMonitoringPayload = {
  stopCode?: string
  fetchedAt?: string
  responseTimestamp?: string
  arrivals?: Array<{
    routeShortName?: string
    destinationName?: string
    minutesAway?: number | null
    trackingState?: string
    schedulePunctuality?: string | null
    scheduleDeltaMinutes?: number | null
    numberOfStopsAway?: number | null
    proximityText?: string | null
    aimedArrivalTime?: string | null
    expectedArrivalTime?: string | null
    occupancy?: {
      summary?: string | null
      loadFactor?: string | null
      passengerCount?: number | null
      capacity?: number | null
    } | null
  }>
}

export type StatenStopPayload = {
  code?: string
  name?: string
  fetchedAt?: string
}

export function normalizeArrivals(raw: StatenMonitoringPayload | null | undefined): StatenArrival[] {
  const list = raw?.arrivals ?? []
  const out: StatenArrival[] = []
  for (const item of list) {
    const routeShortName = typeof item.routeShortName === 'string' ? item.routeShortName.trim() : ''
    if (!routeShortName) continue
    const minutesRaw = item.minutesAway
    const minutesAway =
      typeof minutesRaw === 'number' && Number.isFinite(minutesRaw) ? Math.max(0, Math.round(minutesRaw)) : null
    out.push({
      routeShortName,
      destinationName: typeof item.destinationName === 'string' ? item.destinationName.trim() : '',
      minutesAway,
      trackingState: typeof item.trackingState === 'string' ? item.trackingState : 'scheduled',
      schedulePunctuality:
        typeof item.schedulePunctuality === 'string' ? item.schedulePunctuality : null,
      numberOfStopsAway:
        typeof item.numberOfStopsAway === 'number' && Number.isFinite(item.numberOfStopsAway)
          ? item.numberOfStopsAway
          : null,
      proximityText: typeof item.proximityText === 'string' ? item.proximityText.trim() : null,
      occupancy: item.occupancy
        ? {
            summary: typeof item.occupancy.summary === 'string' ? item.occupancy.summary : null,
            loadFactor:
              typeof item.occupancy.loadFactor === 'string' ? item.occupancy.loadFactor : null,
          }
        : null,
      aimedArrivalTime:
        typeof item.aimedArrivalTime === 'string' ? item.aimedArrivalTime : null,
      expectedArrivalTime:
        typeof item.expectedArrivalTime === 'string' ? item.expectedArrivalTime : null,
    })
  }
  return out
}

export function splitSoonAndLater(arrivals: StatenArrival[]): {
  soon: StatenArrival[]
  nextLater: StatenArrival | null
} {
  const sorted = [...arrivals].sort((a, b) => {
    const am = a.minutesAway ?? Number.POSITIVE_INFINITY
    const bm = b.minutesAway ?? Number.POSITIVE_INFINITY
    return am - bm
  })
  const soon = sorted.filter(
    (a) => a.minutesAway !== null && a.minutesAway < STATEN_SOON_MINUTES_THRESHOLD,
  )
  const nextLater =
    sorted.find((a) => a.minutesAway === null || a.minutesAway >= STATEN_SOON_MINUTES_THRESHOLD) ??
    null
  return {soon, nextLater}
}

export function formatMinutesAway(minutes: number): string {
  if (minutes <= 0) return 'Due'
  if (minutes === 1) return '1 min'
  return `${minutes} min`
}

export function formatTrackingState(state: string): string {
  if (state === 'live') return 'Live'
  return 'Scheduled'
}

export function formatPunctuality(value: string | null): string | null {
  if (!value) return null
  if (value === 'on_time') return 'On time'
  if (value === 'late') return 'Late'
  if (value === 'early') return 'Early'
  return value.replaceAll('_', ' ')
}

export function formatOccupancy(occ: StatenOccupancy | null): string | null {
  if (!occ) return null
  const factor = occ.loadFactor ?? ''
  if (factor === 'manySeatsAvailable') return 'Seats available'
  if (factor === 'fewSeatsAvailable') return 'Few seats'
  if (factor === 'standingRoomOnly') return 'Standing room'
  if (factor === 'full') return 'Full'
  if (occ.summary === 'seatsAvailable') return 'Seats available'
  if (occ.summary) return occ.summary.replaceAll(/([A-Z])/g, ' $1').trim()
  return null
}

export function formatStopsAway(arrival: StatenArrival): string | null {
  if (arrival.proximityText) return arrival.proximityText
  const n = arrival.numberOfStopsAway
  if (n === null || n === undefined) return null
  if (n === 0) return 'At stop'
  if (n === 1) return '1 stop away'
  return `${n} stops away`
}

export function formatNextAtTime(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}