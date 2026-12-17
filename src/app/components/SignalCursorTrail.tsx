'use client'

import { useEffect, useRef } from 'react'

import { startSignalCursorTrail } from '@/lib/signalCursorTrail'

/** Mounted only from `(portfolio)/layout`; keep the trail engine alive across client navigations. */
export default function SignalCursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    return startSignalCursorTrail(canvas)
  }, [])

  return <canvas ref={canvasRef} className="signal-cursor-trail" aria-hidden />
}