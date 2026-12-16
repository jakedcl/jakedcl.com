/** Pointer fisheye + warp grid + movement ripples (experimental). */

export const POINTER_FISHEYE_TUNING = {
  mapDownscale: 0.14,
  minMap: 56,
  bulgeRadiusPx: 132,
  magnify: 0.4,
  offsetGain: 2,
  dispScale: 32,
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

const {
  mapDownscale: MAP_DOWNSCALE,
  minMap: MIN_MAP,
  bulgeRadiusPx: RADIUS_PX,
  magnify: MAGNIFY,
  offsetGain: OFFSET_GAIN,
  dispScale: DISP_SCALE,
  gridSpacing: GRID_SPACING,
  gridOpacity: GRID_OPACITY,
  gridFadeRadiusMul: GRID_FADE_RADIUS_MUL,
  rippleMax: RIPPLE_MAX,
  rippleSpawnDistPx: RIPPLE_SPAWN_DIST,
  rippleExpandPxPerS: RIPPLE_EXPAND,
  rippleStrength: RIPPLE_STRENGTH,
  rippleDecayPerS: RIPPLE_DECAY,
  rippleRingWidthPx: RIPPLE_RING_WIDTH,
  rippleSpawnMinIntervalMs: RIPPLE_MIN_MS,
  idleMs: IDLE_MS,
} = POINTER_FISHEYE_TUNING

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
  let dataUrl = ''

  function enabled(): boolean {
    return !reduceMq.matches
  }

  function localPointer(rect: DOMRect): Point {
    return { x: pointer.x - rect.left, y: pointer.y - rect.top }
  }

  function sizeMapFor() {
    surfW = Math.max(surface.clientWidth, 1)
    surfH = Math.max(surface.clientHeight, 1)
    mapW = Math.max(MIN_MAP, Math.round(surfW * MAP_DOWNSCALE))
    mapH = Math.max(MIN_MAP, Math.round(surfH * MAP_DOWNSCALE))
    dispCanvas.width = mapW
    dispCanvas.height = mapH

    const pad = RADIUS_PX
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

    const img = ctx.createImageData(mapW, mapH)
    const data = img.data
    const radius = fineMq.matches ? RADIUS_PX : RADIUS_PX * 0.85
    const magnify = fineMq.matches ? MAGNIFY : MAGNIFY * 0.62
    const gain = fineMq.matches ? OFFSET_GAIN : OFFSET_GAIN * 0.55
    const scale = fineMq.matches ? DISP_SCALE : DISP_SCALE * 0.72
    dispMap.setAttribute('scale', String(scale))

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
  }

  function syncFeImage() {
    const next = dispCanvas.toDataURL('image/png')
    if (next === dataUrl) return
    dataUrl = next
    feImage.setAttribute('href', dataUrl)
  }

  function clearGrid() {
    gridCtx.setTransform(1, 0, 0, 1, 0, 0)
    gridCtx.clearRect(0, 0, gridCanvas.width, gridCanvas.height)
  }

  function paintGrid(rect: DOMRect) {
    const local = localPointer(rect)
    const fadeR = RADIUS_PX * GRID_FADE_RADIUS_MUL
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

  function isActive(now: number): boolean {
    if (!enabled()) return false
    if (ripples.length > 0) return true
    if (touchActive) return true
    if (fineMq.matches) {
      return pointer.x > -9000 && now - lastMoveTime <= IDLE_MS
    }
    return false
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
    updateRipples(dt)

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
    sizeMapFor()
    paintDisplacement(rect)
    syncFeImage()
    applyFilter(true)
    paintGrid(rect)
  }

  function kickLoop() {
    if (!raf) {
      lastFrame = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  function onPointerMove(e: PointerEvent) {
    if (reduceMq.matches) return
    pointer = { x: e.clientX, y: e.clientY }
    lastMoveTime = performance.now()

    const rect = surface.getBoundingClientRect()
    const local = localPointer(rect)

    if (fineMq.matches) {
      trySpawnFromMotion(rect, local)
      kickLoop()
      return
    }
    if (e.pointerType === 'touch' && touchActive) {
      trySpawnFromMotion(rect, local)
      kickLoop()
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (reduceMq.matches) return
    if (!fineMq.matches && e.pointerType === 'touch') {
      touchActive = true
      pointer = { x: e.clientX, y: e.clientY }
      lastMoveTime = performance.now()
      distSinceRipple = 0
      lastRipplePoint = { x: -9999, y: -9999 }
      const rect = surface.getBoundingClientRect()
      spawnRipple(localPointer(rect))
      kickLoop()
    }
  }

  function endTouch(e?: PointerEvent) {
    if (e && e.pointerType !== 'touch') return
    if (!touchActive) return
    touchActive = false
    pointer = { x: -9999, y: -9999 }
    distSinceRipple = 0
    lastRipplePoint = { x: -9999, y: -9999 }
    kickLoop()
  }

  function onPointerUp(e: PointerEvent) {
    if (fineMq.matches) return
    endTouch(e)
  }

  function onReduceChange() {
    if (reduceMq.matches) {
      touchActive = false
      pointer = { x: -9999, y: -9999 }
      ripples = []
      shutdown()
    }
  }

  function onResize() {
    if (raf) kickLoop()
  }

  reduceMq.addEventListener('change', onReduceChange)
  fineMq.addEventListener('change', () => {
    endTouch()
    ripples = []
    shutdown()
  })
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })

  return () => {
    shutdown()
    reduceMq.removeEventListener('change', onReduceChange)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    gridCanvas.remove()
    applyFilter(false)
  }
}