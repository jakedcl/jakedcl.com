import {NextResponse} from 'next/server'

import {
  isValidStatenStopId,
  normalizeArrivals,
  parseAllowedStatenDataUrl,
  type StatenMonitoringPayload,
  type StatenStopPayload,
} from '@/lib/statenArrivals'

export const revalidate = 25

const UPSTREAM_REVALIDATE = 25

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      next: {revalidate: UPSTREAM_REVALIDATE},
      headers: {accept: 'application/json'},
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const {searchParams} = new URL(request.url)
  const stopId = searchParams.get('stopId')?.trim() ?? ''
  const dataUrlParam = searchParams.get('dataUrl')?.trim() ?? ''

  if (!isValidStatenStopId(stopId)) {
    return NextResponse.json({error: 'invalid_stop'}, {status: 400})
  }

  const origin = parseAllowedStatenDataUrl(dataUrlParam)
  if (!origin) {
    return NextResponse.json({error: 'invalid_data_url'}, {status: 400})
  }

  const [monitoring, stop] = await Promise.all([
    fetchJson<StatenMonitoringPayload>(`${origin}/api/stops/${stopId}/monitoring`),
    fetchJson<StatenStopPayload>(`${origin}/api/stops/${stopId}`),
  ])

  if (!monitoring || !stop) {
    return NextResponse.json({error: 'upstream_unavailable'}, {status: 502})
  }

  const arrivals = normalizeArrivals(monitoring)
  const servedAt = new Date().toISOString()

  return NextResponse.json(
    {
      stopCode: stop.code ?? stopId,
      stopName: typeof stop.name === 'string' ? stop.name.trim() : '',
      upstreamFetchedAt: monitoring.fetchedAt ?? stop.fetchedAt ?? null,
      servedAt,
      arrivals,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=25, stale-while-revalidate=60',
      },
    },
  )
}