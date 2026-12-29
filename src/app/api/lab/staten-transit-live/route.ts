import {NextResponse} from 'next/server'

import {normalizeArrivals, type StatenMonitoringPayload} from '@/lib/statenArrivals'

export const dynamic = 'force-dynamic'

const UPSTREAM = 'https://statentransit.dcldev.com'
/** Downtown Manhattan — Broadway / Barclay St (app nearby preset). */
const CENTER = {lat: 40.712076, lon: -74.008112}
const NEARBY_RADIUS_M = 650

type NearbyPayload = {
  results?: Array<{
    routeShortName?: string
    stopId?: string
    stopName?: string
    distanceLabel?: string
  }>
  placeLabel?: string
  asOf?: string
}

type StopPayload = {code?: string; name?: string; lat?: number; lon?: number}

type VehiclesPayload = {
  asOf?: string
  vehicles?: Array<{
    route?: string
    lat?: number
    lon?: number
    bearing?: number
    direction?: string
    id?: string
  }>
}

async function upstreamJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${UPSTREAM}${path}`, {
      headers: {accept: 'application/json'},
      cache: 'no-store',
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function GET() {
  const params = new URLSearchParams({
    lat: String(CENTER.lat),
    lon: String(CENTER.lon),
    radius: String(NEARBY_RADIUS_M),
    direction: 'from_city',
  })

  const [nearby, vehiclesPayload] = await Promise.all([
    upstreamJson<NearbyPayload>(`/api/routes/nearby?${params}`),
    upstreamJson<VehiclesPayload>('/api/vehicles'),
  ])

  const seenStops = new Set<string>()
  const stopRefs: Array<{stopId: string; stopName: string; distanceLabel: string; routes: string[]}> = []
  for (const row of nearby?.results ?? []) {
    const stopId = row.stopId?.trim()
    if (!stopId || seenStops.has(stopId)) continue
    seenStops.add(stopId)
    stopRefs.push({
      stopId,
      stopName: row.stopName?.trim() || stopId,
      distanceLabel: row.distanceLabel?.trim() || '',
      routes: row.routeShortName ? [row.routeShortName] : [],
    })
    if (stopRefs.length >= 4) break
  }

  const stops = await Promise.all(
    stopRefs.map(async (ref) => {
      const [stop, monitoring] = await Promise.all([
        upstreamJson<StopPayload>(`/api/stops/${ref.stopId}`),
        upstreamJson<StatenMonitoringPayload>(`/api/stops/${ref.stopId}/monitoring`),
      ])
      const arrivals = normalizeArrivals(monitoring).slice(0, 4).map((a) => ({
        route: a.routeShortName,
        minutesAway: a.minutesAway,
        tracking: a.trackingState,
        destination: a.destinationName,
      }))
      return {
        stopId: ref.stopId,
        name: stop?.name?.trim() || ref.stopName,
        lat: typeof stop?.lat === 'number' ? stop.lat : null,
        lon: typeof stop?.lon === 'number' ? stop.lon : null,
        distanceLabel: ref.distanceLabel,
        arrivals,
      }
    }),
  )

  const vehicles = (vehiclesPayload?.vehicles ?? [])
    .filter(
      (v) =>
        typeof v.lat === 'number' &&
        typeof v.lon === 'number' &&
        v.lat >= 40.49 &&
        v.lat <= 40.92 &&
        v.lon >= -74.35 &&
        v.lon <= -73.85,
    )
    .map((v) => ({
      route: v.route ?? '',
      lat: v.lat as number,
      lon: v.lon as number,
      bearing: typeof v.bearing === 'number' ? v.bearing : 0,
      direction: v.direction ?? '',
      id: v.id ?? '',
    }))

  return NextResponse.json(
    {
      ok: true,
      asOf: vehiclesPayload?.asOf ?? nearby?.asOf ?? new Date().toISOString(),
      center: CENTER,
      placeLabel: nearby?.placeLabel ?? 'Downtown Manhattan',
      vehicles,
      stops,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=8, stale-while-revalidate=20',
      },
    },
  )
}