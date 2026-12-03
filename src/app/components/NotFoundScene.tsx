'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { contentLinkClass } from '@/lib/contentLink'
import { GLOBE, TAU } from '@/lib/globe/engine'
import { createScatter, drawScatter, stepScatter, toggleScatter } from '@/lib/globe/scatter'
import { portfolioBody, portfolioSpaceNudge, portfolioSpaceSection } from '@/lib/portfolioUi'

// The 404 page: a big "404" printed as four color plates that slip out of register as the
// pointer moves, with the net globe's rings drifting apart in front. Click (or the hint
// button) puts the globe back together. Heading, text, link and hint come from Studio >
// Site-wide > "Page not found" page. Reduced motion: aligned plates, still rings.
const PLATE_COLORS = [
  'var(--signal-yellow)',
  'var(--signal-blue)',
  'var(--signal-red)',
  'var(--signal-green)',
]
const PLATE_PULL: Array<[number, number]> = [
  [-1, 0.4],
  [0.7, -0.8],
  [1, 0.6],
  [-0.5, -1],
]

export default function NotFoundScene({
  title,
  body,
  linkLabel,
  hint,
}: {
  title: string
  body: string
  linkLabel: string
  hint: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ReturnType<typeof createScatter> | null>(null)
  const rerender = useRef<() => void>(() => {})
  const platesRef = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const scene = createScatter()
    sceneRef.current = scene
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = window.matchMedia('(hover: none)').matches
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()
    let tx = 0
    let ty = 0
    let px = 0
    let py = 0

    function fit() {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function plates() {
      const s = Math.min(w, h) * 0.035
      platesRef.current.forEach((el, k) => {
        if (el) el.style.transform = `translate(${PLATE_PULL[k][0] * px * s}px, ${PLATE_PULL[k][1] * py * s}px)`
      })
    }

    function draw(now: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      const spin = GLOBE.spin + (reduced ? 0 : now * GLOBE.slowSpinPerMs * 0.6)
      drawScatter(ctx, scene, w / 2, h * 0.42, Math.min(w, h) * 0.27, spin % TAU)
    }

    function frame(now: number) {
      raf = 0
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (touch) {
        tx = Math.sin(now / 2200)
        ty = Math.cos(now / 2900) * 0.6
      }
      px += (tx - px) * 0.08
      py += (ty - py) * 0.08
      stepScatter(scene, dt)
      plates()
      draw(now)
      schedule()
    }

    function schedule() {
      if (!reduced && !document.hidden && !raf) raf = requestAnimationFrame(frame)
    }

    function still() {
      stepScatter(scene, 0, true)
      draw(performance.now())
    }

    rerender.current = () => {
      if (reduced) still()
    }

    function onMove(e: PointerEvent) {
      tx = (e.clientX / window.innerWidth - 0.5) * 2
      ty = (e.clientY / window.innerHeight - 0.5) * 2
    }

    fit()
    if (reduced) still()
    else schedule()
    const resize = new ResizeObserver(() => {
      fit()
      if (reduced) still()
    })
    resize.observe(canvas)
    window.addEventListener('pointermove', onMove)
    const onVisibility = () => {
      last = performance.now()
      schedule()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  function toggle() {
    if (!sceneRef.current) return
    toggleScatter(sceneRef.current)
    rerender.current()
  }

  return (
    <main
      ref={stageRef}
      onClick={toggle}
      className="portfolio-shell not-found-scene relative flex min-h-screen flex-col items-center justify-end overflow-hidden bg-background px-5 pb-[12vh] text-center text-ink"
    >
      <div className="not-found-plates" aria-hidden>
        {PLATE_COLORS.map((color, k) => (
          <span
            key={color}
            ref={(el) => {
              platesRef.current[k] = el
            }}
            className="not-found-plate"
            style={{ color }}
          >
            404
          </span>
        ))}
      </div>
      <canvas ref={canvasRef} className="not-found-canvas" aria-hidden />
      <div className="not-found-text">
        {title ? <h1 className="font-shape text-3xl font-extrabold tracking-tight">{title}</h1> : null}
        {body ? <p className={`mx-auto max-w-md ${portfolioBody} ${portfolioSpaceNudge}`}>{body}</p> : null}
        {linkLabel ? (
          <Link
            href="/"
            onClick={(e) => e.stopPropagation()}
            className={`${contentLinkClass} ${portfolioSpaceSection} inline-block`}
          >
            {linkLabel}
          </Link>
        ) : null}
        {hint ? (
          <button type="button" className="not-found-hint" onClick={toggle}>
            {hint}
          </button>
        ) : null}
      </div>
    </main>
  )
}
