'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

import { startSignalCursorTrail } from '@/lib/signalCursorTrail'

function isExcludedPath(pathname: string): boolean {
  return pathname.startsWith('/studio') || pathname.startsWith('/admin')
}

export default function SignalCursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    if (isExcludedPath(pathname)) return
    const canvas = canvasRef.current
    if (!canvas) return
    return startSignalCursorTrail(canvas)
  }, [pathname])

  if (isExcludedPath(pathname)) return null

  return <canvas ref={canvasRef} className="signal-cursor-trail" aria-hidden />
}