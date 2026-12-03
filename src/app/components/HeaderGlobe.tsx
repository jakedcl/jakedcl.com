'use client'

import { useEffect, useRef } from 'react'

import { GLOBE, TAU, drawGlobe, preset, radiusFor } from '@/lib/globe/engine'

// The net globe at the right end of the JAKE DCL line (Studio does not control it; the
// colors and angles live in src/lib/globe/config.json).
// With `zap` it appears after the name has been typed: it starts as a point, grows to full
// size already spinning fast, and eases down to the slow resting spin. Without it, it is
// simply spinning slowly. Reduced motion: a still globe.
const ZAP_GROW_MS = 700
const ZAP_FAST_PER_MS = 0.03
const ZAP_EASE_MS = 1100

function easeOutBack(t: number) {
  const c1 = 1.4
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

export default function HeaderGlobe({
  zap,
  zapDelaySeconds,
}: {
  /** Replay the zap-in (home intro). Read once when the globe mounts. */
  zap: boolean
  /** Seconds after mount to start the zap: just after the last letter is typed. */
  zapDelaySeconds: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const initial = useRef({ zap, delay: zapDelaySeconds * 1000 })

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
      if (!reduced) {
        const age = doZap ? now - mountedAt - delay : now - mountedAt
        if (doZap && age < 0) return
        const t = Math.max(0, age)
        spin = GLOBE.spin + slow * t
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
      if (reduced || !onScreen || document.hidden || raf) return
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
