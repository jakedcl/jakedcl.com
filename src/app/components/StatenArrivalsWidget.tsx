'use client'

import Image from 'next/image'
import {useCallback, useEffect, useRef, useState} from 'react'

import {
  formatMinutesAway,
  formatNextAtTime,
  formatOccupancy,
  formatPunctuality,
  formatStopsAway,
  formatTrackingState,
  splitSoonAndLater,
  type StatenArrival,
} from '@/lib/statenArrivals'
import type {ProjectDemo} from '@/lib/projectDemo'

type Payload = {
  stopName: string
  stopCode: string
  servedAt: string
  arrivals: StatenArrival[]
}

const REFRESH_MS = 30_000

type Props = {
  demo: ProjectDemo
  load: boolean
  onScreen: boolean
}

export default function StatenArrivalsWidget({demo, load, onScreen}: Props) {
  const [data, setData] = useState<Payload | null>(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [updatedAgo, setUpdatedAgo] = useState<number | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const servedAtRef = useRef<string | null>(null)

  const fetchData = useCallback(async () => {
    if (!demo.dataUrl || !demo.stopId) return
    setLoading((prev) => prev || servedAtRef.current === null)
    setError(false)
    try {
      const params = new URLSearchParams({
        dataUrl: demo.dataUrl,
        stopId: demo.stopId,
      })
      const res = await fetch(`/api/demo/staten-arrivals?${params.toString()}`, {
        cache: 'no-store',
      })
      if (!res.ok) throw new Error('bad status')
      const json = (await res.json()) as Payload
      setData(json)
      servedAtRef.current = json.servedAt
      setUpdatedAgo(0)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [demo.dataUrl, demo.stopId])

  useEffect(() => {
    if (!load) return
    void fetchData()
  }, [load, fetchData])

  useEffect(() => {
    if (!load || !onScreen) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      void fetchData()
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load, onScreen, fetchData])

  useEffect(() => {
    if (!onScreen) return
    const tick = () => {
      const served = servedAtRef.current
      if (!served) return
      const seconds = Math.max(0, Math.round((Date.now() - new Date(served).getTime()) / 1000))
      setUpdatedAgo(seconds)
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [onScreen, data])

  const labels = demo.labels
  const fallback = demo.fallbackImage

  if (error && !data) {
    return (
      <DemoStatePanel label={labels.error} fallback={fallback} />
    )
  }

  if (loading && !data) {
    return <DemoStatePanel label={labels.loading} fallback={fallback} />
  }

  if (!data) return null

  const {soon, nextLater} = splitSoonAndLater(data.arrivals)
  const stopTitle = data.stopName || demo.heading

  return (
    <div ref={rootRef} className="work-demo__widget work-demo__widget--staten">
      {stopTitle ? <p className="work-demo__widget-stop">{stopTitle}</p> : null}
      {soon.length > 0 ? (
        <ul className="work-demo__arrivals">
          {soon.map((arrival, index) => (
            <li key={`${arrival.routeShortName}-${arrival.destinationName}-${index}`} className="work-demo__arrival">
              <ArrivalRow arrival={arrival} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="work-demo__empty">
          {labels.empty}
          {nextLater
            ? (() => {
                const at = formatNextAtTime(
                  nextLater.expectedArrivalTime ?? nextLater.aimedArrivalTime,
                )
                return at ? ` Next at ${at}.` : ''
              })()
            : ''}
        </p>
      )}
      {updatedAgo !== null ? (
        <p className="work-demo__updated">Updated {updatedAgo}s ago</p>
      ) : null}
    </div>
  )
}

function ArrivalRow({arrival}: {arrival: StatenArrival}) {
  const minutes =
    arrival.minutesAway !== null ? formatMinutesAway(arrival.minutesAway) : '—'
  const punctuality = formatPunctuality(arrival.schedulePunctuality)
  const occupancy = formatOccupancy(arrival.occupancy)
  const stopsAway = formatStopsAway(arrival)

  return (
    <>
      <span className="work-demo__route">{arrival.routeShortName}</span>
      <span className="work-demo__minutes">{minutes}</span>
      <span className="work-demo__meta">
        <span>{formatTrackingState(arrival.trackingState)}</span>
        {punctuality ? <span>{punctuality}</span> : null}
        {occupancy ? <span>{occupancy}</span> : null}
        {stopsAway ? <span>{stopsAway}</span> : null}
      </span>
      {arrival.destinationName ? (
        <span className="work-demo__dest">{arrival.destinationName}</span>
      ) : null}
    </>
  )
}

function DemoStatePanel({
  label,
  fallback,
}: {
  label: string
  fallback: ProjectDemo['fallbackImage']
}) {
  return (
    <div className="work-demo__state">
      {fallback?.url ? (
        <Image
          src={fallback.url}
          alt={fallback.alt}
          width={fallback.width ?? 640}
          height={fallback.height ?? 400}
          className="work-demo__fallback"
        />
      ) : null}
      <p>{label}</p>
    </div>
  )
}