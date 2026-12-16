/** Signal Cursor lab Trail (mode 2); drawn behind the native system cursor. */

import {
  isPointInSidebarRail,
  isSignalButtonBurstTarget,
} from '@/lib/portfolioPointerZones'

const SIG = ['#f5c518', '#0066ff', '#e10600', '#00a651'] as const
const HIST_MAX = 24
const BURST_COUNT = 8
const TRAIL_FADE_OUT_PER_FRAME = 0.08

type Point = { x: number; y: number }
type Burst = { x: number; y: number; vx: number; vy: number; l: number; c: string }

export function startSignalCursorTrail(canvas: HTMLCanvasElement): () => void {
  const paintCtx = canvas.getContext('2d')
  if (!paintCtx) return () => {}
  const paint: CanvasRenderingContext2D = paintCtx

  const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)')
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')

  let w = 0
  let h = 0
  let dpr = 1
  let raf = 0
  let pointer: Point = { x: -99, y: -99 }
  const hist: Point[] = []
  let bursts: Burst[] = []
  let trailZone = false
  let trailFade = 0
  let burstSpawnTotal = 0

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = window.innerWidth
    h = window.innerHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
  }

  function spawnBurst(clientX: number, clientY: number) {
    for (let i = 0; i < BURST_COUNT; i++) {
      const a = (i * Math.PI) / 4
      bursts.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(a) * 4,
        vy: Math.sin(a) * 4,
        l: 1,
        c: SIG[i % 4],
      })
    }
    burstSpawnTotal += 1
  }

  function onPointerMove(e: PointerEvent) {
    if (!fineMq.matches) return
    pointer = { x: e.clientX, y: e.clientY }
    const inZone = isPointInSidebarRail(e.clientX, e.clientY)
    if (inZone) {
      trailZone = true
      trailFade = 1
    } else if (trailZone) {
      trailZone = false
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (!fineMq.matches || reduceMq.matches) return
    const inZone = isPointInSidebarRail(e.clientX, e.clientY)
    if (inZone || isSignalButtonBurstTarget(e.target)) {
      spawnBurst(e.clientX, e.clientY)
    }
  }

  function drawTrail(alpha: number) {
    if (alpha <= 0 || !hist.length) return
    paint.globalAlpha = alpha
    hist.forEach((pt, i) => {
      const band = Math.floor((i + HIST_MAX - hist.length) / 6)
      const s = 3 + i * 0.45
      paint.fillStyle = SIG[band % 4]
      paint.fillRect(pt.x - s / 2, pt.y - s / 2, s, s)
    })
    paint.globalAlpha = 1
  }

  function drawStaticMark() {
    if (!trailZone && trailFade <= 0.02) return
    paint.fillStyle = SIG[0]
    paint.fillRect(pointer.x - 7, pointer.y - 7, 14, 14)
    paint.strokeStyle = '#0a0a0a'
    paint.lineWidth = 2
    paint.strokeRect(pointer.x - 7, pointer.y - 7, 14, 14)
  }

  function drawBursts() {
    for (const b of bursts) {
      b.x += b.vx
      b.y += b.vy
      b.vx *= 0.92
      b.vy *= 0.92
      b.l -= 0.035
      paint.globalAlpha = Math.max(0, b.l)
      paint.fillStyle = b.c
      paint.fillRect(b.x - 4, b.y - 4, 8, 8)
    }
    paint.globalAlpha = 1
    bursts = bursts.filter((b) => b.l > 0)
  }

  function frame() {
    raf = requestAnimationFrame(frame)
    if (!fineMq.matches) {
      paint.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint.clearRect(0, 0, w, h)
      return
    }

    if (trailZone) {
      trailFade = Math.min(1, trailFade + 0.2)
    } else if (trailFade > 0) {
      trailFade = Math.max(0, trailFade - TRAIL_FADE_OUT_PER_FRAME)
      if (hist.length > 0) hist.shift()
    }

    paint.setTransform(dpr, 0, 0, dpr, 0, 0)
    paint.clearRect(0, 0, w, h)
    if (pointer.x < 0) return

    if (reduceMq.matches) {
      drawStaticMark()
      return
    }

    if (trailZone) {
      hist.push({ x: pointer.x, y: pointer.y })
      if (hist.length > HIST_MAX) hist.shift()
    }

    drawBursts()
    drawTrail(trailFade)
    exposeDebug()
  }

  function exposeDebug() {
    if (typeof window === 'undefined') return
    ;(
      window as Window & { __signalCursorTrailDebug?: () => unknown }
    ).__signalCursorTrailDebug = () => ({
      trailZone,
      trailFade,
      histLen: hist.length,
      burstSpawnTotal,
      activeBursts: bursts.length,
    })
  }

  exposeDebug()
  size()
  window.addEventListener('resize', size)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerdown', onPointerDown)
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', size)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
  }
}