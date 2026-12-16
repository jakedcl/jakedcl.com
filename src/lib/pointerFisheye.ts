/** Pointer fisheye + warp grid + movement ripples (experimental). */

export const POINTER_FISHEYE_TUNING = {
  mapDownscale: 0.14,
  minMap: 56,
  bulgeRadiusPx: 132,
  magnify: 0.4,
  offsetGain: 2,
  dispScale: 32,
  pressRadiusMul: 1.24,
  pressMagnifyMul: 1.38,
  pressEaseInMs: 260,
  pressEaseOutMs: 280,
  gridSpacing: 26,
  gridOpacity: 0.11,
  gridFadeRadiusMul: 1.08,
  rippleMax: 6,
  rippleSpawnDistPx: 40,
  rippleExpandPxPerS: 260,
  rippleStrength: 12,
  rippleDecayPerS: 2.4,
  rippleRingWidthPx: 14,
  rippleSpawnMinIntervalMs: 70,
  idleMs: 100,
} as const

const T = POINTER_FISHEYE_TUNING

const MAP_DOWNSCALE = T.mapDownscale
const MIN_MAP = T.minMap
const RADIUS_PX = T.bulgeRadiusPx
const MAGNIFY = T.magnify
const OFFSET_GAIN = T.offsetGain
const DISP_SCALE = T.dispScale
const PRESS_RADIUS_MUL = T.pressRadiusMul
const PRESS_MAGNIFY_MUL = T.pressMagnifyMul
const PRESS_EASE_IN_MS = T.pressEaseInMs
const PRESS_EASE_OUT_MS = T.pressEaseOutMs
const GRID_SPACING = T.gridSpacing
const GRID_OPACITY = T.gridOpacity
const GRID_FADE_RADIUS_MUL = T.gridFadeRadiusMul
const RIPPLE_MAX = T.rippleMax
const RIPPLE_SPAWN_DIST = T.rippleSpawnDistPx
const RIPPLE_EXPAND = T.rippleExpandPxPerS
const RIPPLE_STRENGTH = T.rippleStrength
const RIPPLE_DECAY = T.rippleDecayPerS
const RIPPLE_RING_WIDTH = T.rippleRingWidthPx
const RIPPLE_MIN_MS = T.rippleSpawnMinIntervalMs
const IDLE_MS = T.idleMs

export const POINTER_FISHEYE_DISP_SCALE = DISP_SCALE

type Point = { x: number; y: number }

type Ripple = { x: number; y: number; r: number; amp: number }

export type PointerFisheyeOptions = {
  surfaces: HTMLElement[]
  filterUrl: string
  filterEl: SVGFilterElement
  feImage: SVGFEImageElement
  dispMap: SVGFEDisplacementMapElement
  dispCanvas: HTMLCanvasElement
  fineMq: MediaQueryList
  reduceMq: MediaQueryList
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeToward(current: number, target: number, dt: number, easeMs: number): number {
  if (easeMs <= 0) return target
  const k = 1 - Math.exp((-dt * 1000) / easeMs)
  return current + (target - current) * k
}

export function startPointerFisheye({
  surfaces,
  filterUrl,
  filterEl,
  feImage,
  dispMap,
  dispCanvas,
  fineMq,
  reduceMq,
}: PointerFisheyeOptions): () => void {
  const paintCtx = dispCanvas.getContext('2d', { willReadFrequently: true })
  if (!paintCtx) return () => {}
  const ctx: CanvasRenderingContext2D = paintCtx

  const surface = surfaces[0]
  if (!surface) return () => {}

  const gridCanvas = document.createElement('canvas')
  gridCanvas.className = 'pointer-fisheye-grid'
  gridCanvas.setAttribute('aria-hidden', 'true')
  if (getComputedStyle(surface).position === 'static') {
    surface.style.position = 'relative'
  }
  surface.prepend(gridCanvas)

  const gridPaintCtx = gridCanvas.getContext('2d')
  if (!gridPaintCtx) {
    gridCanvas.remove()
    return () => {}
  }
  const gridCtx: CanvasRenderingContext2D = gridPaintCtx

  let touchActive = false
  let pressTarget = 0
  let pressT = 0
  let pointer: Point = { x: -9999, y: -9999 }
  let lastMoveTime = 0
  let lastSpawnTime = 0
  let distSinceRipple = 0
  let lastRipplePoint: Point = { x: -9999, y: -9999 }
  let ripples: Ripple[] = []
  let mapW = 0
  let mapH = 0
  let surfW = 0
  let surfH = 0
  let gridDpr = 1
  let filterOn = false
  let raf = 0
  let lastFrame = 0
  let mapRevision = 0
  let lastSyncedRevision = -1
  let mapHref = ''
  let lastPaintKey = ''

  function enabled(): boolean {
    return !reduceMq.matches
  }

  function localPointer(rect: DOMRect): Point {
    return { x: pointer.x - rect.left, y: pointer.y - rect.top }
  }

  function bulgeScalars(): {
    radius: number
    magnify: number
    gain: number
    scale: number
  } {
    const coarse = !fineMq.matches
    const baseR = RADIUS_PX * (coarse ? 0.85 : 1)
    const baseM = MAGNIFY * (coarse ? 0.62 : 1)
    const press = pressT
    return {
      radius: baseR * lerp(1, PRESS_RADIUS_MUL, press),
      magnify: baseM * lerp(1, PRESS_MAGNIFY_MUL, press),
      gain: OFFSET_GAIN * (coarse ? 0.55 : 1),
      scale: DISP_SCALE * (coarse ? 0.72 : 1),
    }
  }

  function sizeMapFor() {
    const nextW = Math.max(surface.clientWidth, 1)
    const nextH = Math.max(surface.clientHeight, 1)
    const sizeChanged = nextW !== surfW || nextH !== surfH
    surfW = nextW
    surfH = nextH
    const nextMapW = Math.max(MIN_MAP, Math.round(surfW * MAP_DOWNSCALE))
    const nextMapH = Math.max(MIN_MAP, Math.round(surfH * MAP_DOWNSCALE))
    if (sizeChanged || nextMapW !== mapW || nextMapH !== mapH) {
      mapW = nextMapW
      mapH = nextMapH
      dispCanvas.width = mapW
      dispCanvas.height = mapH
    }

    const pad = RADIUS_PX * PRESS_RADIUS_MUL * 1.1
    filterEl.setAttribute('x', String(-pad))
    filterEl.setAttribute('y', String(-pad))
    filterEl.setAttribute('width', String(surfW + pad * 2))
    filterEl.setAttribute('height', String(surfH + pad * 2))
    feImage.setAttribute('x', '0')
    feImage.setAttribute('y', '0')
    feImage.setAttribute('width', String(surfW))
    feImage.setAttribute('height', String(surfH))
  }

  function sizeGrid() {
    gridDpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(surface.clientWidth, 1)
    const h = Math.max(surface.clientHeight, 1)
    gridCanvas.width = Math.round(w * gridDpr)
    gridCanvas.height = Math.round(h * gridDpr)
    gridCanvas.style.width = `${w}px`
    gridCanvas.style.height = `${h}px`
  }

  function applyFilter(on: boolean) {
    if (filterOn === on) return
    filterOn = on
    for (const el of surfaces) {
      el.style.filter = on ? filterUrl : ''
    }
  }

  function rippleOffsets(sx: number, sy: number): { ox: number; oy: number } {
    let ox = 0
    let oy = 0
    for (const rip of ripples) {
      const dx = sx - rip.x
      const dy = sy - rip.y
      const dist = Math.hypot(dx, dy)
      const dr = dist - rip.r
      if (Math.abs(dr) > RIPPLE_RING_WIDTH || rip.amp < 0.02) continue
      const ring = (1 - Math.abs(dr) / RIPPLE_RING_WIDTH) * rip.amp
      if (dist > 0.5) {
        ox += (dx / dist) * ring
        oy += (dy / dist) * ring
      }
    }
    return { ox, oy }
  }

  function paintDisplacement(rect: DOMRect) {
    const w = Math.max(rect.width, 1)
    const h = Math.max(rect.height, 1)
    const local = localPointer(rect)
    const { radius, magnify, gain, scale } = bulgeScalars()
    dispMap.setAttribute('scale', String(scale))

    const img = ctx.createImageData(mapW, mapH)
    const data = img.data

    for (let j = 0; j < mapH; j++) {
      const sy = ((j + 0.5) / mapH) * h
      for (let i = 0; i < mapW; i++) {
        const sx = ((i + 0.5) / mapW) * w
        const dx = sx - local.x
        const dy = sy - local.y
        const dist = Math.hypot(dx, dy)
        let offsetX = 0
        let offsetY = 0
        if (dist > 0.5 && dist < radius) {
          const t = 1 - dist / radius
          const ease = t * t * (3 - 2 * t)
          const pull = 1 - ease * magnify
          const srcX = local.x + dx * pull
          const srcY = local.y + dy * pull
          offsetX = (srcX - sx) * gain
          offsetY = (srcY - sy) * gain
        }
        const rip = rippleOffsets(sx, sy)
        offsetX += rip.ox
        offsetY += rip.oy
        const idx = (j * mapW + i) * 4
        data[idx] = Math.round(Math.max(0, Math.min(255, 128 + offsetX)))
        data[idx + 1] = Math.round(Math.max(0, Math.min(255, 128 + offsetY)))
        data[idx + 2] = 128
        data[idx + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    mapRevision += 1
  }

  function syncFeImageIfNeeded() {
    if (mapRevision === lastSyncedRevision) return
    lastSyncedRevision = mapRevision
    const next = dispCanvas.toDataURL('image/jpeg', 0.92)
    if (next === mapHref) return
    mapHref = next
    feImage.setAttribute('href', mapHref)
  }

  function clearGrid() {
    gridCtx.setTransform(1, 0, 0, 1, 0, 0)
    gridCtx.clearRect(0, 0, gridCanvas.width, gridCanvas.height)
  }

  function paintGrid(rect: DOMRect) {
    const local = localPointer(rect)
    const { radius } = bulgeScalars()
    const fadeR = radius * GRID_FADE_RADIUS_MUL
    const w = Math.max(rect.width, 1)
    const h = Math.max(rect.height, 1)

    sizeGrid()
    gridCtx.setTransform(gridDpr, 0, 0, gridDpr, 0, 0)
    gridCtx.clearRect(0, 0, w, h)

    gridCtx.save()
    gridCtx.beginPath()
    gridCtx.arc(local.x, local.y, fadeR, 0, Math.PI * 2)
    gridCtx.clip()
    gridCtx.strokeStyle = `rgba(10, 10, 10, ${GRID_OPACITY})`
    gridCtx.lineWidth = 1

    const x0 = Math.floor((local.x - fadeR) / GRID_SPACING) * GRID_SPACING
    const y0 = Math.floor((local.y - fadeR) / GRID_SPACING) * GRID_SPACING
    const x1 = local.x + fadeR
    const y1 = local.y + fadeR

    for (let x = x0; x <= x1; x += GRID_SPACING) {
      gridCtx.beginPath()
      gridCtx.moveTo(x, Math.max(0, local.y - fadeR))
      gridCtx.lineTo(x, Math.min(h, local.y + fadeR))
      gridCtx.stroke()
    }
    for (let y = y0; y <= y1; y += GRID_SPACING) {
      gridCtx.beginPath()
      gridCtx.moveTo(Math.max(0, local.x - fadeR), y)
      gridCtx.lineTo(Math.min(w, local.x + fadeR), y)
      gridCtx.stroke()
    }
    gridCtx.restore()

    const edge = fadeR * 0.82
    const grd = gridCtx.createRadialGradient(
      local.x,
      local.y,
      edge * 0.35,
      local.x,
      local.y,
      fadeR,
    )
    grd.addColorStop(0, 'rgba(0,0,0,0)')
    grd.addColorStop(1, 'rgba(246,243,236,0.55)')
    gridCtx.save()
    gridCtx.globalCompositeOperation = 'destination-out'
    gridCtx.fillStyle = grd
    gridCtx.fillRect(local.x - fadeR, local.y - fadeR, fadeR * 2, fadeR * 2)
    gridCtx.restore()
  }

  function updateRipples(dt: number) {
    if (!ripples.length) return
    for (const rip of ripples) {
      rip.r += RIPPLE_EXPAND * dt
      rip.amp *= Math.exp(-RIPPLE_DECAY * dt)
    }
    ripples = ripples.filter((r) => r.amp > 0.04)
  }

  function spawnRipple(local: Point) {
    const now = performance.now()
    if (now - lastSpawnTime < RIPPLE_MIN_MS) return
    lastSpawnTime = now
    if (ripples.length >= RIPPLE_MAX) ripples.shift()
    ripples.push({ x: local.x, y: local.y, r: 10, amp: RIPPLE_STRENGTH })
  }

  function trySpawnFromMotion(rect: DOMRect, local: Point) {
    if (lastRipplePoint.x < -1000) {
      lastRipplePoint = local
      return
    }
    const step = Math.hypot(local.x - lastRipplePoint.x, local.y - lastRipplePoint.y)
    distSinceRipple += step
    lastRipplePoint = local
    if (distSinceRipple >= RIPPLE_SPAWN_DIST) {
      spawnRipple(local)
      distSinceRipple = 0
    }
  }

  function pressEasing(): boolean {
    return Math.abs(pressT - pressTarget) > 0.006
  }

  function isActive(now: number): boolean {
    if (!enabled()) return false
    if (pressTarget > 0 || pressEasing()) return true
    if (ripples.length > 0) return true
    if (touchActive) return true
    if (fineMq.matches) {
      return pointer.x > -9000 && now - lastMoveTime <= IDLE_MS
    }
    return false
  }

  function updatePress(dt: number) {
    const easeMs = pressTarget > pressT ? PRESS_EASE_IN_MS : PRESS_EASE_OUT_MS
    const next = easeToward(pressT, pressTarget, dt, easeMs)
    if (Math.abs(next - pressT) > 1e-5) pressT = next
  }

  function shutdown() {
    applyFilter(false)
    clearGrid()
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0.016)
    lastFrame = now
    updatePress(dt)
    const hadRipples = ripples.length > 0
    updateRipples(dt)
    const ripplesAnimating = hadRipples || ripples.length > 0

    if (!enabled()) {
      shutdown()
      return
    }

    if (!isActive(now)) {
      applyFilter(false)
      clearGrid()
      cancelAnimationFrame(raf)
      raf = 0
      return
    }

    const rect = surface.getBoundingClientRect()
    const movedRecently = now - lastMoveTime <= IDLE_MS
    const animating =
      movedRecently || pressEasing() || ripplesAnimating || touchActive
    const rippleKey = ripples
      .map((r) => `${r.x | 0},${r.y | 0},${r.r | 0},${(r.amp * 10) | 0}`)
      .join(';')
    const paintKey = `${pointer.x | 0},${pointer.y | 0},${pressT.toFixed(4)},${rippleKey}`

    if (animating || paintKey !== lastPaintKey) {
      lastPaintKey = paintKey
      sizeMapFor()
      paintDisplacement(rect)
      syncFeImageIfNeeded()
      paintGrid(rect)
    }
    applyFilter(true)
  }

  function kickLoop() {
    if (!raf) {
      lastFrame = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  function setPointerClient(clientX: number, clientY: number) {
    pointer = { x: clientX, y: clientY }
    lastMoveTime = performance.now()
  }

  function beginPressAt(clientX: number, clientY: number) {
    if (reduceMq.matches) return
    setPointerClient(clientX, clientY)
    pressTarget = 1
    const rect = surface.getBoundingClientRect()
    distSinceRipple = 0
    lastRipplePoint = { x: -9999, y: -9999 }
    spawnRipple(localPointer(rect))
    kickLoop()
  }

  function releasePress() {
    pressTarget = 0
    kickLoop()
  }

  function finishTouchGesture() {
    if (!touchActive) return
    touchActive = false
    pointer = { x: -9999, y: -9999 }
    distSinceRipple = 0
    lastRipplePoint = { x: -9999, y: -9999 }
    releasePress()
  }

  function touchFollow(e: TouchEvent) {
    const t = e.touches[0]
    if (!t) return
    setPointerClient(t.clientX, t.clientY)
    const rect = surface.getBoundingClientRect()
    trySpawnFromMotion(rect, localPointer(rect))
    kickLoop()
  }

  function onTouchStart(e: TouchEvent) {
    if (reduceMq.matches || fineMq.matches) return
    if (!e.touches[0]) return
    touchActive = true
    beginPressAt(e.touches[0].clientX, e.touches[0].clientY)
  }

  function onTouchMove(e: TouchEvent) {
    if (reduceMq.matches || fineMq.matches || !touchActive) return
    touchFollow(e)
  }

  function onTouchEnd(e: TouchEvent) {
    if (fineMq.matches) return
    if (e.touches.length > 0) {
      touchFollow(e)
      return
    }
    finishTouchGesture()
  }

  function onTouchCancel(e: TouchEvent) {
    if (fineMq.matches) return
    if (e.touches.length > 0) {
      touchFollow(e)
      return
    }
    finishTouchGesture()
  }

  function onPointerMove(e: PointerEvent) {
    if (reduceMq.matches || !fineMq.matches) return
    setPointerClient(e.clientX, e.clientY)
    const rect = surface.getBoundingClientRect()
    const local = localPointer(rect)
    if (pressTarget > 0 || e.buttons > 0) {
      trySpawnFromMotion(rect, local)
    }
    kickLoop()
  }

  function onPointerDown(e: PointerEvent) {
    if (reduceMq.matches || !fineMq.matches) return
    if (e.button !== 0) return
    beginPressAt(e.clientX, e.clientY)
  }

  function onPointerUp(e: PointerEvent) {
    if (reduceMq.matches || !fineMq.matches) return
    if (e.button !== 0) return
    releasePress()
    kickLoop()
  }

  function onPointerCancel(e: PointerEvent) {
    if (touchActive && e.pointerType === 'touch') return
    if (fineMq.matches && e.pointerType !== 'touch' && e.buttons === 0) {
      releasePress()
      kickLoop()
    }
  }

  function onReduceChange() {
    if (reduceMq.matches) {
      finishTouchGesture()
      pressTarget = 0
      pressT = 0
      ripples = []
      shutdown()
    }
  }

  function onResize() {
    kickLoop()
  }

  reduceMq.addEventListener('change', onReduceChange)
  fineMq.addEventListener('change', () => {
    finishTouchGesture()
    ripples = []
    pressTarget = 0
    pressT = 0
    shutdown()
  })
  const touchOpts = { passive: true } as const
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointerMove, touchOpts)
  window.addEventListener('pointerdown', onPointerDown, touchOpts)
  window.addEventListener('pointerup', onPointerUp, touchOpts)
  window.addEventListener('pointercancel', onPointerCancel, touchOpts)
  surface.addEventListener('touchstart', onTouchStart, touchOpts)
  surface.addEventListener('touchmove', onTouchMove, touchOpts)
  surface.addEventListener('touchend', onTouchEnd, touchOpts)
  surface.addEventListener('touchcancel', onTouchCancel, touchOpts)

  return () => {
    shutdown()
    reduceMq.removeEventListener('change', onReduceChange)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    surface.removeEventListener('touchstart', onTouchStart)
    surface.removeEventListener('touchmove', onTouchMove)
    surface.removeEventListener('touchend', onTouchEnd)
    surface.removeEventListener('touchcancel', onTouchCancel)
    gridCanvas.remove()
    applyFilter(false)
  }
}