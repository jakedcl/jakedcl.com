'use client'

import { useEffect, useRef } from 'react'

import { GLOBE, TAU, drawGlobe, preset, radiusFor } from '@/lib/globe/engine'

// The net globe at the right end of the JAKE DCL line (Studio does not control it; the
// colors and angles live in src/lib/globe/config.json).
// With `zap` it appears after the name has been typed: it starts as a point, grows to full
// size already spinning fast, and eases down to the slow resting spin. Without it, it is
// simply spinning slowly. Reduced motion: a still globe.
// With navSectionCount set, eases to a quarter-turn (per section) like the Work Menu lab piece.
const ZAP_GROW_MS = 700
const ZAP_FAST_PER_MS = 0.03
const ZAP_EASE_MS = 1100
const NAV_SPIN_EASE = 0.08
// One extra turn when the globe is tapped as the menu button.
const BURST_EASE_MS = 420

function easeOutBack(t: number) {
  const c1 = 1.4
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

export default function HeaderGlobe({
  zap,
  zapDelaySeconds,
  navSpinIndex,
  navSectionCount,
  spinBurst = 0,
}: {
  /** Replay the zap-in (home intro). Read once when the globe mounts. */
  zap: boolean
  /** Seconds after mount to start the zap: just after the last letter is typed. */
  zapDelaySeconds: number
  /** Section index for sidebar nav (0-based); eases globe spin when navSectionCount is set. */
  navSpinIndex?: number
  /** Number of sidebar nav sections; enables lab-style section spin when > 0. */
  navSectionCount?: number
  /** Each increase adds one fast, easing turn. */
  spinBurst?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const initial = useRef({ zap, delay: zapDelaySeconds * 1000 })
  const navSpinIndexRef = useRef(navSpinIndex ?? 0)
  const navSectionCountRef = useRef(navSectionCount ?? 0)
  const burstAtRef = useRef<number | null>(null)

  useEffect(() => {
    navSpinIndexRef.current = navSpinIndex ?? 0
    navSectionCountRef.current = navSectionCount ?? 0
  }, [navSpinIndex, navSectionCount])

  useEffect(() => {
    if (spinBurst > 0) burstAtRef.current = performance.now()
  }, [spinBurst])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const p = preset('header')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const { zap: doZap, delay } = initial.current
    const mountedAt = performance.now()
    const slow = GLOBE.slowSpinPerMs
    let raf = 0
    let onScreen = true
    let width = 0
    let navEasedSpin = GLOBE.spin

    function navTargetSpin() {
      const count = navSectionCountRef.current
      if (count <= 0) return GLOBE.spin
      const idx = navSpinIndexRef.current
      return GLOBE.spin + idx * (TAU / count)
    }

    function fit() {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(now: number) {
      if (!ctx || width === 0) return
      ctx.clearRect(0, 0, width, width)
      let scale = 1
      let spin = GLOBE.spin
      const navSections = navSectionCountRef.current

      if (navSections > 0) {
        const target = navTargetSpin()
        navEasedSpin += (target - navEasedSpin) * (reduced ? 1 : NAV_SPIN_EASE)
        spin = navEasedSpin
      } else if (!reduced) {
        const age = doZap ? now - mountedAt - delay : now - mountedAt
        if (doZap && age < 0) return
        const t = Math.max(0, age)
        spin = GLOBE.spin + slow * t
        // A full turn ends where it began, so a finished burst leaves no jump.
        const burstAt = burstAtRef.current
        if (burstAt !== null) {
          spin += TAU * (1 - Math.exp(-Math.max(0, now - burstAt) / BURST_EASE_MS))
        }
        if (doZap) {
          spin += (ZAP_FAST_PER_MS - slow) * ZAP_EASE_MS * (1 - Math.exp(-t / ZAP_EASE_MS))
          scale = Math.max(0.02, easeOutBack(Math.min(1, t / ZAP_GROW_MS)))
        }
      }

      drawGlobe(ctx, width / 2, width / 2, radiusFor(width, p) * scale, p, spin % TAU)
    }

    function loop(now: number) {
      raf = 0
      draw(now)
      schedule()
    }

    function schedule() {
      if (!onScreen || document.hidden || raf) return
      if (reduced && navSectionCountRef.current <= 0) return
      raf = requestAnimationFrame(loop)
    }

    fit()
    draw(performance.now())
    schedule()

    const resize = new ResizeObserver(() => {
      fit()
      draw(performance.now())
    })
    resize.observe(canvas)
    const visible = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      schedule()
    })
    visible.observe(canvas)
    const onVisibility = () => schedule()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      visible.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} className="intro-globe" aria-hidden />
}