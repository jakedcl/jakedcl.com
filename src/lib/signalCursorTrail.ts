/** Signal Cursor lab Trail (mode 2); drawn behind the native system cursor. */

import { isPointInSidebarRail, portfolioSidebarElement } from '@/lib/portfolioPointerZones'

const SIG = ['#f5c518', '#0066ff', '#e10600', '#00a651'] as const
const HIST_MAX = 24
const BURST_COUNT = 8
const TRAIL_FADE_OUT_PER_FRAME = 0.08

type Point = { x: number; y: number }
type Burst = { x: number; y: number; vx: number; vy: number; l: number; c: string }

/** Re-entering the rail after leaving elsewhere — drop stale hist to avoid a streak from the old Y. */
export function shouldClearTrailOnZoneEnter(
  wasInZone: boolean,
  inZone: boolean,
): boolean {
  return inZone && !wasInZone
}

export function startSignalCursorTrail(canvas: HTMLCanvasElement): () => void {
  const paintCtx = canvas.getContext('2d', { alpha: true })
  if (!paintCtx) return () => {}
  const paint: CanvasRenderingContext2D = paintCtx

  const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)')
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const touchOpts = { passive: true } as const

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
    w = Math.ceil(portfolioSidebarElement()?.getBoundingClientRect().right ?? 0)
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
    kickLoop()
  }

  function onPointerMove(e: PointerEvent) {
    if (!fineMq.matches) return
    pointer = { x: e.clientX, y: e.clientY }
    const inZone = isPointInSidebarRail(e.clientX, e.clientY)
    if (inZone) {
      if (shouldClearTrailOnZoneEnter(trailZone, true)) {
        hist.length = 0
      }
      trailZone = true
      trailFade = 1
      kickLoop()
    } else if (trailZone) {
      trailZone = false
      kickLoop()
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (!fineMq.matches || reduceMq.matches) return
    const inZone = isPointInSidebarRail(e.clientX, e.clientY)
    if (inZone) {
      spawnBurst(e.clientX, e.clientY)
    }
  }

  function onPointerLeave() {
    trailZone = false
    kickLoop()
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

  function needsAnimation(): boolean {
    if (!fineMq.matches) return false
    if (pointer.x < 0) return false
    if (bursts.length > 0) return true
    if (trailZone) return true
    if (trailFade > 0.02 || hist.length > 0) return true
    if (reduceMq.matches && trailFade > 0.02) return true
    return false
  }

  function kickLoop() {
    if (!raf && needsAnimation()) {
      raf = requestAnimationFrame(frame)
    }
  }

  function frame() {
    raf = 0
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
      if (needsAnimation()) raf = requestAnimationFrame(frame)
      return
    }

    if (trailZone) {
      hist.push({ x: pointer.x, y: pointer.y })
      if (hist.length > HIST_MAX) hist.shift()
    }

    drawBursts()
    drawTrail(trailFade)
    exposeDebug()

    if (needsAnimation()) raf = requestAnimationFrame(frame)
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

  function onFineMqChange() {
    if (!fineMq.matches) {
      cancelAnimationFrame(raf)
      raf = 0
      hist.length = 0
      bursts = []
      trailZone = false
      trailFade = 0
      paint.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint.clearRect(0, 0, w, h)
    }
  }

  exposeDebug()
  size()
  const sidebar = portfolioSidebarElement()
  const sidebarObserver = new ResizeObserver(size)
  if (sidebar) sidebarObserver.observe(sidebar)
  window.addEventListener('resize', size, touchOpts)
  window.addEventListener('pointermove', onPointerMove, touchOpts)
  window.addEventListener('pointerdown', onPointerDown, touchOpts)
  document.documentElement.addEventListener('pointerleave', onPointerLeave, touchOpts)
  fineMq.addEventListener('change', onFineMqChange)

  return () => {
    cancelAnimationFrame(raf)
    sidebarObserver.disconnect()
    window.removeEventListener('resize', size)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    document.documentElement.removeEventListener('pointerleave', onPointerLeave)
    fineMq.removeEventListener('change', onFineMqChange)
  }
}