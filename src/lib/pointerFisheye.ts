/** Pointer fisheye + lab warp grid + colored ripple waves. */

import { isPointInFisheyeMain } from '@/lib/portfolioPointerZones'

const SIG = ['#f5c518', '#0066ff', '#e10600', '#00a651'] as const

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
  gridSpacing: 34,
  gridOpacity: 0.14,
  gridLineWidth: 1.1,
  gridFadeRadiusMul: 1.08,
  warpBulgeSigma: 130,
  warpBulgePull: 70,
  warpBulgeYMul: 0.6,
  /** Fine pointer / desktop mouse: slightly lower peak grid pull (bulge σ unchanged). */
  fineWarpBulgePullMul: 0.5,
  finePointerSmoothMul: 0.78,
  /** Coarse / touch: gentler grid warp. */
  coarseWarpBulgeSigmaMul: 0.52,
  coarseWarpBulgePullMul: 0.42,
  coarseWarpBulgePressMul: 0.72,
  coarseWavePushMul: 0.5,
  coarseLensFadeRadiusMul: 0.62,
  coarseSmallRippleStrengthMul: 0.45,
  coarseRippleSpawnDistMul: 1.75,
  pointerSmooth: 0.18,
  waveLifePadding: 160,
  waveBandWidth: 90,
  waveExpandPxPerS: 540,
  wavePushStrength: 30,
  waveRippleBandDiv: 22,
  waveMax: 5,
  motionWaveLifeMul: 0.45,
  rippleSpawnDistPx: 40,
  rippleSpawnMinIntervalMs: 70,
  dotSquareThreshold: 8,
  dotRippleThreshold: 0.03,
  dotSquareSizeDiv: 9,
  dotSquareBase: 2,
  dotRippleSizeMul: 13,
  dotRippleRadiusBase: 3,
  dotRippleAlphaBase: 0.45,
  dotRippleAlphaMul: 1,
  smallRippleStrength: 12,
  smallRippleRingWidthPx: 14,
  smallRippleDecayPerS: 2.4,
  smallRippleExpandPxPerS: 260,
  idleFadeMs: 1200,
  presenceFadeMs: 400,
  /** Coarse-pointer: fade warp grid out over this after last touch end/move chain. */
  touchFadeOutMs: 1000,
  lensFadeRadiusPx: 200,
} as const

const T = POINTER_FISHEYE_TUNING

export const POINTER_FISHEYE_DISP_SCALE = T.dispScale

type Point = { x: number; y: number }

type WarpPoint = {
  x: number
  y: number
  disp: number
  ripple: number
  color: string | null
}

type WaveRipple = { x: number; y: number; t: number; n: number; life: number }

type SmallRipple = { x: number; y: number; r: number; amp: number }

export type PointerFisheyeOptions = {
  gridMount: HTMLElement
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

function waveLife(): number {
  return Math.hypot(window.innerWidth, window.innerHeight) + T.waveLifePadding
}

/**
 * WebKit/Safari intermittently blanks and flickers large subtrees with a live
 * SVG feImage + feDisplacementMap filter (especially when swapping data: PNG hrefs).
 * Skip the SVG displacement filter on Safari and iOS WebKit while keeping the warp grid.
 */
export function shouldSkipSvgFisheyeFilter(
  userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent,
): boolean {
  if (!userAgent) return false
  if (/iP(hone|ad|od)/i.test(userAgent)) return true
  return (
    /AppleWebKit/i.test(userAgent) &&
    !/Chrome\/|Chromium\/|Edg\/|OPR\/|Firefox\//i.test(userAgent)
  )
}

export function startPointerFisheye({
  gridMount,
  surfaces,
  filterUrl,
  filterEl,
  feImage,
  dispMap,
  dispCanvas,
  fineMq,
  reduceMq,
}: PointerFisheyeOptions): () => void {
  const paintCtx = dispCanvas.getContext('2d')
  if (!paintCtx) return () => {}
  const ctx: CanvasRenderingContext2D = paintCtx

  const surface = gridMount
  const filterTarget = surfaces[0]
  if (!filterTarget) return () => {}

  const gridCanvas = document.createElement('canvas')
  gridCanvas.className = 'pointer-fisheye-grid'
  gridCanvas.setAttribute('aria-hidden', 'true')
  if (getComputedStyle(surface).position === 'static') {
    surface.style.position = 'relative'
  }
  surface.insertBefore(gridCanvas, surface.firstChild)

  const gridPaintCtx = gridCanvas.getContext('2d', { alpha: true })
  if (!gridPaintCtx) {
    gridCanvas.remove()
    return () => {}
  }
  const gridCtx: CanvasRenderingContext2D = gridPaintCtx
  const allowSvgFilter = !shouldSkipSvgFisheyeFilter()

  let touchActive = false
  let pressTarget = 0
  let pressT = 0
  let pointer: Point = { x: -9999, y: -9999 }
  let smooth: Point = { x: -9999, y: -9999 }
  let waveSerial = 0
  let waves: WaveRipple[] = []
  let smallRipples: SmallRipple[] = []
  let lastMoveTime = 0
  let lastSpawnTime = 0
  let distSinceRipple = 0
  let lastRipplePoint: Point = { x: -9999, y: -9999 }
  let mapW = 0
  let mapH = 0
  let surfW = 0
  let surfH = 0
  let gridDpr = 1
  let gridViewW = 0
  let gridViewH = 0
  let gridResizeCount = 0
  let presence = 0
  let presenceTarget = 0
  let pointerInWindow = false
  let touchFadeOutStart = 0
  let filterOn = false
  let raf = 0
  let lastFrame = 0
  let mapRevision = 0
  let lastSyncedRevision = -1
  let mapHref = ''
  let lastPaintKey = ''
  let mapImage: ImageData | null = null
  const gridPtPool: WarpPoint[] = []

  function enabled(): boolean {
    return !reduceMq.matches
  }

  function coarsePointer(): boolean {
    return !fineMq.matches
  }

  function localPointerFromRect(rect: DOMRect): Point {
    return { x: pointer.x - rect.left, y: pointer.y - rect.top }
  }

  function pointerInMain(): boolean {
    if (pointer.x < -9000) return false
    return isPointInFisheyeMain(pointer.x, pointer.y, surface)
  }

  function clientInMain(clientX: number, clientY: number): boolean {
    return isPointInFisheyeMain(clientX, clientY, surface)
  }

  function bulgeScalars(): {
    radius: number
    magnify: number
    gain: number
    scale: number
    pullMul: number
  } {
    const coarse = coarsePointer()
    const baseR = T.bulgeRadiusPx * (coarse ? 0.85 : 1)
    const baseM = T.magnify * (coarse ? 0.62 : 1)
    const press = pressT
    const pres = Math.max(0, Math.min(1, presence))
    return {
      radius: baseR * lerp(1, T.pressRadiusMul, press),
      magnify: baseM * lerp(1, T.pressMagnifyMul, press) * pres,
      gain: T.offsetGain * (coarse ? 0.55 : 1) * pres,
      scale: T.dispScale * (coarse ? 0.72 : 1) * pres,
      pullMul: lerp(1, T.pressMagnifyMul, press) * pres,
    }
  }

  function sizeMapFor() {
    const nextW = Math.max(filterTarget.clientWidth, 1)
    const nextH = Math.max(filterTarget.clientHeight, 1)
    const sizeChanged = nextW !== surfW || nextH !== surfH
    surfW = nextW
    surfH = nextH
    const nextMapW = Math.max(T.minMap, Math.round(surfW * T.mapDownscale))
    const nextMapH = Math.max(T.minMap, Math.round(surfH * T.mapDownscale))
    if (sizeChanged || nextMapW !== mapW || nextMapH !== mapH) {
      mapW = nextMapW
      mapH = nextMapH
      dispCanvas.width = mapW
      dispCanvas.height = mapH
    }

    const pad = T.bulgeRadiusPx * T.pressRadiusMul * 1.1
    filterEl.setAttribute('x', String(-pad))
    filterEl.setAttribute('y', String(-pad))
    filterEl.setAttribute('width', String(surfW + pad * 2))
    filterEl.setAttribute('height', String(surfH + pad * 2))
    feImage.setAttribute('x', '0')
    feImage.setAttribute('y', '0')
    feImage.setAttribute('width', String(surfW))
    feImage.setAttribute('height', String(surfH))
  }

  let lastBandTop = -1
  let lastBandH = -1

  function layoutGridViewport(bandTop: number, bandH: number) {
    if (bandH !== lastBandH) {
      lastBandH = bandH
      gridCanvas.style.left = '0'
      gridCanvas.style.top = '0'
      gridCanvas.style.right = 'auto'
      gridCanvas.style.bottom = 'auto'
      gridCanvas.style.width = '100%'
      gridCanvas.style.height = `${bandH}px`
    }
    if (bandTop !== lastBandTop) {
      lastBandTop = bandTop
      gridCanvas.style.transform = `translate3d(0, ${bandTop}px, 0)`
    }
  }

  function sizeGridViewport(bandTop: number, bandH: number, surfaceW: number) {
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(Math.round(surfaceW), 1)
    const h = Math.max(Math.round(bandH), 1)
    layoutGridViewport(bandTop, h)
    if (
      w !== gridViewW ||
      h !== gridViewH ||
      nextDpr !== gridDpr
    ) {
      gridViewW = w
      gridViewH = h
      gridDpr = nextDpr
      gridCanvas.width = Math.round(w * gridDpr)
      gridCanvas.height = Math.round(h * gridDpr)
      gridResizeCount += 1
    }
  }

  let lastGridOpacity = -1

  function applyPresence() {
    const strength = Math.max(0, Math.min(1, presence))
    const needsFilter =
      allowSvgFilter &&
      (strength > 0.02 ||
        pressEasing() ||
        pressTarget > 0 ||
        touchActive)
    if (filterOn !== needsFilter) {
      filterOn = needsFilter
      for (const el of surfaces) {
        el.style.filter = needsFilter ? filterUrl : ''
        el.style.opacity = ''
      }
    }
    if (Math.abs(lastGridOpacity - strength) > 0.008) {
      lastGridOpacity = strength
      gridCanvas.style.opacity = strength > 0.02 ? String(strength) : '0'
    }
  }

  function wavePushAt(
    sx: number,
    sy: number,
    list: WaveRipple[],
  ): { ox: number; oy: number } {
    let ox = 0
    let oy = 0
    const push = T.wavePushStrength * (coarsePointer() ? T.coarseWavePushMul : 1)
    for (const r of list) {
      const qx = sx - r.x
      const qy = sy - r.y
      const q = Math.hypot(qx, qy) || 1
      const k = Math.abs(q - r.t)
      const fade = 1 - r.t / r.life
      if (k >= T.waveBandWidth || fade <= 0) continue
      const e = (1 - k / T.waveBandWidth) * fade
      const a = e * push
      ox += (qx / q) * a
      oy += (qy / q) * a
    }
    return { ox, oy }
  }

  function smallRippleOffsets(sx: number, sy: number): { ox: number; oy: number } {
    let ox = 0
    let oy = 0
    for (const rip of smallRipples) {
      const dx = sx - rip.x
      const dy = sy - rip.y
      const dist = Math.hypot(dx, dy)
      const dr = dist - rip.r
      if (Math.abs(dr) > T.smallRippleRingWidthPx || rip.amp < 0.02) continue
      const ring = (1 - Math.abs(dr) / T.smallRippleRingWidthPx) * rip.amp
      if (dist > 0.5) {
        ox += (dx / dist) * ring
        oy += (dy / dist) * ring
      }
    }
    return { ox, oy }
  }

  function fillWarpPoint(
    out: WarpPoint,
    px: number,
    py: number,
    mx: number,
    my: number,
    pullMul: number,
  ) {
    const dx = px - mx
    const dy = py - my
    const d = Math.hypot(dx, dy) || 1
    const coarse = coarsePointer()
    const sigma =
      T.warpBulgeSigma * (coarse ? T.coarseWarpBulgeSigmaMul : 1)
    const pullBase =
      T.warpBulgePull *
      (coarse ? T.coarseWarpBulgePullMul : T.fineWarpBulgePullMul)
    const effectivePullMul = coarse ? pullMul * T.coarseWarpBulgePressMul : pullMul
    const wavePush = T.wavePushStrength * (coarse ? T.coarseWavePushMul : 1)
    const f = Math.exp((-d * d) / (2 * sigma * sigma)) * pullBase * effectivePullMul
    let rx = 0
    let ry = 0
    let rf = 0
    let best = 0
    let bc: string | null = null
    for (const r of waves) {
      const qx = px - r.x
      const qy = py - r.y
      const q = Math.hypot(qx, qy) || 1
      const k = Math.abs(q - r.t)
      const fade = 1 - r.t / r.life
      if (k >= T.waveBandWidth || fade <= 0) continue
      const e = (1 - k / T.waveBandWidth) * fade
      const a = e * wavePush
      rx += (qx / q) * a
      ry += (qy / q) * a
      rf += a * 0.9
      if (e > best) {
        best = e
        const ang = (Math.atan2(qy, qx) / (Math.PI * 2)) * 8
        const band = (r.t - q) / T.waveRippleBandDiv
        const idx = (((Math.floor(ang + band) + r.n) % 4) + 4) % 4
        bc = SIG[idx]
      }
    }
    out.x = px + (dx / d) * f + rx
    out.y = py + (dy / d) * f * T.warpBulgeYMul + ry
    out.disp = f + rf
    out.ripple = best
    out.color = bc
  }

  function ensureMapImage(): ImageData {
    if (!mapImage || mapImage.width !== mapW || mapImage.height !== mapH) {
      mapImage = ctx.createImageData(mapW, mapH)
    }
    return mapImage
  }

  function paintDisplacement(fRect: DOMRect) {
    const w = Math.max(fRect.width, 1)
    const h = Math.max(fRect.height, 1)
    let focalX = pointer.x - fRect.left
    let focalY = pointer.y - fRect.top
    if (pointer.x < -9000) {
      if (smooth.x > -1000) {
        focalX = smooth.x
        focalY = smooth.y
      } else if (lastRipplePoint.x > -1000) {
        focalX = lastRipplePoint.x
        focalY = lastRipplePoint.y
      }
    }
    const fl = { x: focalX, y: focalY }
    const { radius, magnify, gain, scale } = bulgeScalars()
    dispMap.setAttribute('scale', String(scale))

    const img = ensureMapImage()
    const data = img.data

    for (let j = 0; j < mapH; j++) {
      const sy = ((j + 0.5) / mapH) * h
      for (let i = 0; i < mapW; i++) {
        const sx = ((i + 0.5) / mapW) * w
        const dx = sx - fl.x
        const dy = sy - fl.y
        const dist = Math.hypot(dx, dy)
        let offsetX = 0
        let offsetY = 0
        if (dist > 0.5 && dist < radius) {
          const t = 1 - dist / radius
          const ease = t * t * (3 - 2 * t)
          const pull = 1 - ease * magnify
          const srcX = fl.x + dx * pull
          const srcY = fl.y + dy * pull
          offsetX = (srcX - sx) * gain
          offsetY = (srcY - sy) * gain
        }
        const wave = wavePushAt(sx, sy, waves)
        const small = smallRippleOffsets(sx, sy)
        offsetX += wave.ox + small.ox
        offsetY += wave.oy + small.oy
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
    // feImage must use a data: PNG URI — blob: hrefs are rejected in filter chains.
    const next = dispCanvas.toDataURL('image/png')
    if (next === mapHref) return
    mapHref = next
    feImage.setAttribute('href', mapHref)
  }

  function clearGrid() {
    gridCtx.setTransform(1, 0, 0, 1, 0, 0)
    gridCtx.clearRect(0, 0, gridCanvas.width, gridCanvas.height)
  }

  function viewportDrawBounds(rect: DOMRect, h: number) {
    const pad = T.waveBandWidth + T.gridSpacing * 3
    const top = Math.max(0, -rect.top - pad)
    const bottom = Math.min(h, window.innerHeight - rect.top + pad)
    const left = 0
    const right = Math.max(rect.width, 1)
    return { top, bottom, left, right }
  }

  function lensAlphaAt(px: number, py: number, mx: number, my: number): number {
    const d = Math.hypot(px - mx, py - my)
    const sigma =
      T.lensFadeRadiusPx *
      (coarsePointer() ? T.coarseLensFadeRadiusMul : 1)
    let a = Math.exp((-d * d) / (2 * sigma * sigma))
    for (const r of waves) {
      const q = Math.hypot(px - r.x, py - r.y) || 1
      const k = Math.abs(q - r.t)
      const fade = 1 - r.t / r.life
      if (k < T.waveBandWidth && fade > 0) {
        a = Math.max(a, (1 - k / T.waveBandWidth) * fade * 0.85)
      }
    }
    return Math.min(1, a)
  }

  function paintGrid(rect: DOMRect, mx: number, my: number, pullMul: number) {
    const h = Math.max(surface.clientHeight, 1)
    const vis = viewportDrawBounds(rect, h)
    const pad = T.waveBandWidth + T.gridSpacing * 3
    const bandH = Math.max(1, Math.min(h, Math.ceil(window.innerHeight + pad * 2)))
    const bandTop = Math.max(0, Math.min(h - bandH, Math.floor(vis.top)))
    const gap = T.gridSpacing
    const yOff = -bandTop

    sizeGridViewport(bandTop, bandH, surface.clientWidth)
    gridCtx.setTransform(gridDpr, 0, 0, gridDpr, 0, 0)
    gridCtx.clearRect(0, 0, gridViewW, gridViewH)

    const i0 = Math.floor(vis.left / gap)
    const i1 = Math.ceil(vis.right / gap)
    const j0 = Math.floor(vis.top / gap)
    const j1 = Math.ceil(vis.bottom / gap)
    const cols = i1 - i0 + 1
    const rows = j1 - j0 + 1
    if (cols <= 0 || rows <= 0) return

    const need = cols * rows
    while (gridPtPool.length < need) {
      gridPtPool.push({ x: 0, y: 0, disp: 0, ripple: 0, color: null })
    }
    let pti = 0
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        fillWarpPoint(
          gridPtPool[pti++]!,
          (i0 + i) * gap,
          (j0 + j) * gap,
          mx,
          my,
          pullMul,
        )
      }
    }
    const ptAt = (row: number, col: number) => gridPtPool[row * cols + col]!

    gridCtx.lineWidth = T.gridLineWidth

    const toCanvasY = (surfaceY: number) => surfaceY + yOff

    for (let j = 0; j < rows; j++) {
      const midY = (j0 + j) * gap
      const la = lensAlphaAt(mx, midY, mx, my) * T.gridOpacity
      if (la < 0.02) continue
      gridCtx.beginPath()
      for (let i = 0; i < cols; i++) {
        const p = ptAt(j, i)
        const cx = p.x
        const cy = toCanvasY(p.y)
        if (i) gridCtx.lineTo(cx, cy)
        else gridCtx.moveTo(cx, cy)
      }
      gridCtx.strokeStyle = `rgba(10, 10, 10, ${la})`
      gridCtx.stroke()
    }
    for (let i = 0; i < cols; i++) {
      const midX = (i0 + i) * gap
      const la = lensAlphaAt(midX, my, mx, my) * T.gridOpacity
      if (la < 0.02) continue
      gridCtx.beginPath()
      for (let j = 0; j < rows; j++) {
        const p = ptAt(j, i)
        const cx = p.x
        const cy = toCanvasY(p.y)
        if (j) gridCtx.lineTo(cx, cy)
        else gridCtx.moveTo(cx, cy)
      }
      gridCtx.strokeStyle = `rgba(10, 10, 10, ${la})`
      gridCtx.stroke()
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const p = ptAt(j, i)
        const gi = i0 + i
        const gj = j0 + j
        const lx = gi * gap
        const ly = gj * gap
        const la = lensAlphaAt(lx, ly, mx, my)
        const cx = p.x
        const cy = toCanvasY(p.y)
        if (p.ripple > T.dotRippleThreshold && p.color) {
          gridCtx.fillStyle = p.color
          const s = T.dotRippleRadiusBase + p.ripple * T.dotRippleSizeMul
          gridCtx.globalAlpha = Math.min(
            1,
            (T.dotRippleAlphaBase + p.ripple * T.dotRippleAlphaMul) * la * presence,
          )
          gridCtx.beginPath()
          gridCtx.arc(cx, cy, s / 2, 0, Math.PI * 2)
          gridCtx.fill()
        } else if (p.disp > T.dotSquareThreshold) {
          gridCtx.fillStyle = SIG[((gi + gj) % 4 + 4) % 4]
          const s = T.dotSquareBase + p.disp / T.dotSquareSizeDiv
          gridCtx.globalAlpha = Math.min(0.55, 0.25 + p.disp / 180) * la * presence
          gridCtx.fillRect(cx - s / 2, cy - s / 2, s, s)
        }
      }
    }
    gridCtx.globalAlpha = 1
  }

  function updateWaves(dt: number) {
    if (!waves.length) return
    const step = T.waveExpandPxPerS * dt
    for (const r of waves) r.t += step
    let w = 0
    for (const r of waves) {
      if (r.t < r.life) waves[w++] = r
    }
    waves.length = w
  }

  function updateSmallRipples(dt: number) {
    if (!smallRipples.length) return
    for (const rip of smallRipples) {
      rip.r += T.smallRippleExpandPxPerS * dt
      rip.amp *= Math.exp(-T.smallRippleDecayPerS * dt)
    }
    smallRipples = smallRipples.filter((r) => r.amp > 0.04)
  }

  function spawnWave(local: Point, full: boolean) {
    const now = performance.now()
    if (now - lastSpawnTime < T.rippleSpawnMinIntervalMs) return
    lastSpawnTime = now
    if (waves.length >= T.waveMax) waves.shift()
    const life = full ? waveLife() : waveLife() * T.motionWaveLifeMul
    waves.push({
      x: local.x,
      y: local.y,
      t: 0,
      n: waveSerial++,
      life,
    })
    if (smallRipples.length >= T.waveMax) smallRipples.shift()
    const smallAmp =
      T.smallRippleStrength *
      0.65 *
      (coarsePointer() ? T.coarseSmallRippleStrengthMul : 1)
    smallRipples.push({ x: local.x, y: local.y, r: 0, amp: smallAmp })
  }

  function trySpawnFromMotion(_rect: DOMRect, local: Point) {
    if (lastRipplePoint.x < -1000) {
      lastRipplePoint = local
      return
    }
    const step = Math.hypot(local.x - lastRipplePoint.x, local.y - lastRipplePoint.y)
    distSinceRipple += step
    lastRipplePoint = local
    const spawnDist =
      T.rippleSpawnDistPx *
      (coarsePointer() ? T.coarseRippleSpawnDistMul : 1)
    if (distSinceRipple >= spawnDist) {
      spawnWave(local, false)
      distSinceRipple = 0
    }
  }

  function wavesActive(): boolean {
    return waves.length > 0 || smallRipples.length > 0
  }

  function pressEasing(): boolean {
    return Math.abs(pressT - pressTarget) > 0.006
  }

  function updatePresenceTarget(now: number) {
    if (!fineMq.matches) {
      // Touch / coarse: full strength while finger is down; after lift, fade out
      // over touchFadeOutMs (see frame fadeMs), not an instant “cursor left”.
      presenceTarget = touchActive ? 1 : 0
      void now
      return
    }
    const inWin =
      pointerInWindow ||
      (fineMq.matches && pointer.x > -9000 && pointer.y > -9000)
    const inMain = pointerInMain()
    const longIdle = now - lastMoveTime > T.idleFadeMs
    const lensOn =
      pressTarget > 0 ||
      wavesActive() ||
      pressEasing() ||
      (inWin && inMain && !longIdle)
    presenceTarget = lensOn ? 1 : 0
  }

  function isActive(): boolean {
    if (!enabled()) return false
    if (presence > 0.02 || presenceTarget > 0) return true
    if (pressEasing()) return true
    if (wavesActive()) return true
    if (touchActive) return true
    if (pressTarget > 0) return true
    return false
  }

  function updatePress(dt: number) {
    const easeMs = pressTarget > pressT ? T.pressEaseInMs : T.pressEaseOutMs
    const next = easeToward(pressT, pressTarget, dt, easeMs)
    if (Math.abs(next - pressT) > 1e-5) pressT = next
  }

  function updateSmooth(local: Point, active: boolean) {
    if (!active || local.x < -1000) return
    if (smooth.x < -1000) {
      smooth = { ...local }
      return
    }
    const smoothK =
      T.pointerSmooth *
      (fineMq.matches ? T.finePointerSmoothMul : 1)
    smooth.x += (local.x - smooth.x) * smoothK
    smooth.y += (local.y - smooth.y) * smoothK
  }

  function shutdown() {
    presence = 0
    presenceTarget = 0
    applyPresence()
    clearGrid()
    mapHref = ''
    feImage.removeAttribute('href')
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  function scheduleNextFrame() {
    if (!raf) raf = requestAnimationFrame(frame)
  }

  function frame(now: number) {
    raf = 0
    const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0.016)
    lastFrame = now
    updatePress(dt)
    updatePresenceTarget(now)
    if (!fineMq.matches) {
      if (touchActive) {
        touchFadeOutStart = 0
        presence = easeToward(presence, 1, dt, T.pressEaseInMs)
      } else if (touchFadeOutStart > 0) {
        presence = easeToward(presence, 0, dt, T.touchFadeOutMs)
        if (presence < 0.015) {
          presence = 0
          touchFadeOutStart = 0
        }
      } else {
        presence = easeToward(presence, 0, dt, T.presenceFadeMs)
      }
    } else {
      const fadeMs =
        presenceTarget > presence ? T.pressEaseInMs : T.presenceFadeMs
      presence = easeToward(presence, presenceTarget, dt, fadeMs)
    }
    updateWaves(dt)
    updateSmallRipples(dt)

    if (!enabled()) {
      shutdown()
      return
    }

    if (!isActive()) {
      applyPresence()
      if (presence <= 0.02) {
        clearGrid()
        smooth = { x: -9999, y: -9999 }
      }
      return
    }

    const rect = surface.getBoundingClientRect()
    const local = localPointerFromRect(rect)
    const trackingPointer =
      touchActive ||
      pressTarget > 0 ||
      (fineMq.matches && pointerInMain())
    updateSmooth(local, trackingPointer && pointerInMain())

    const mx = smooth.x > -1000 ? smooth.x : local.x
    const my = smooth.y > -1000 ? smooth.y : local.y
    const { pullMul } = bulgeScalars()

    const animating =
      presence > 0.02 ||
      pressEasing() ||
      wavesActive() ||
      touchActive ||
      pressTarget > 0 ||
      Math.abs(presence - presenceTarget) > 0.008
    const waveKey = waves.map((r) => `${r.t | 0}`).join(';')
    const paintKey = `${pointer.x | 0},${pointer.y | 0},${mx | 0},${my | 0},${pressT.toFixed(4)},${presence.toFixed(3)},${waveKey}`

    if (animating || paintKey !== lastPaintKey) {
      lastPaintKey = paintKey
      if (allowSvgFilter) {
        sizeMapFor()
        const fRect = filterTarget.getBoundingClientRect()
        paintDisplacement(fRect)
        syncFeImageIfNeeded()
      }
      paintGrid(rect, mx, my, pullMul)
    }
    applyPresence()
    exposeFisheyeDebug()
    scheduleNextFrame()
  }

  function exposeFisheyeDebug() {
    if (typeof window === 'undefined') return
    ;(
      window as Window & { __pointerFisheyeDebug?: () => unknown }
    ).__pointerFisheyeDebug = () => ({
      waves: waves.map((w) => ({ t: w.t, life: w.life })),
      gridResizeCount,
      presence,
      mapHrefKind: mapHref.startsWith('data:')
        ? 'data'
        : mapHref.startsWith('blob:')
          ? 'blob'
          : mapHref
            ? 'other'
            : 'none',
      filterOn,
    })
  }

  function kickLoop() {
    if (!raf) {
      lastFrame = 0
      scheduleNextFrame()
    }
  }

  function setPointerClient(clientX: number, clientY: number) {
    pointer = { x: clientX, y: clientY }
    pointerInWindow = true
    lastMoveTime = performance.now()
  }

  function onDocumentMouseLeave() {
    pointerInWindow = false
  }

  function onDocumentMouseEnter() {
    pointerInWindow = true
  }

  function beginPressAt(clientX: number, clientY: number) {
    if (reduceMq.matches) return
    setPointerClient(clientX, clientY)
    pressTarget = 1
    distSinceRipple = 0
    lastRipplePoint = { x: -9999, y: -9999 }
    lastSpawnTime = 0
    spawnWave(localPointerFromRect(surface.getBoundingClientRect()), true)
    kickLoop()
  }

  function releasePress() {
    pressTarget = 0
    kickLoop()
  }

  function finishTouchGesture() {
    if (!touchActive) return
    touchActive = false
    touchFadeOutStart = performance.now()
    lastMoveTime = performance.now()
    distSinceRipple = 0
    releasePress()
    kickLoop()
  }

  function touchFollow(e: TouchEvent) {
    const t = e.touches[0]
    if (!t) return
    setPointerClient(t.clientX, t.clientY)
    lastMoveTime = performance.now()
    const rect = surface.getBoundingClientRect()
    trySpawnFromMotion(rect, localPointerFromRect(rect))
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
    if (!pointerInMain()) {
      kickLoop()
      return
    }
    const rect = surface.getBoundingClientRect()
    const local = localPointerFromRect(rect)
    if (pressTarget > 0 || e.buttons > 0) {
      trySpawnFromMotion(rect, local)
    }
    kickLoop()
  }

  function onPointerDown(e: PointerEvent) {
    if (reduceMq.matches || !fineMq.matches) return
    if (e.button !== 0) return
    if (!clientInMain(e.clientX, e.clientY)) return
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
      waves = []
      smallRipples = []
      shutdown()
    }
  }

  function onResize() {
    kickLoop()
  }

  function onScroll() {
    kickLoop()
  }

  reduceMq.addEventListener('change', onReduceChange)
  fineMq.addEventListener('change', () => {
    finishTouchGesture()
    waves = []
    smallRipples = []
    pressTarget = 0
    pressT = 0
    shutdown()
  })
  const touchOpts = { passive: true } as const
  document.documentElement.addEventListener('mouseleave', onDocumentMouseLeave)
  document.documentElement.addEventListener('mouseenter', onDocumentMouseEnter)
  window.addEventListener('resize', onResize, touchOpts)
  window.addEventListener('scroll', onScroll, touchOpts)
  window.addEventListener('pointermove', onPointerMove, touchOpts)
  window.addEventListener('pointerdown', onPointerDown, touchOpts)
  window.addEventListener('pointerup', onPointerUp, touchOpts)
  window.addEventListener('pointercancel', onPointerCancel, touchOpts)
  surface.addEventListener('touchstart', onTouchStart, touchOpts)
  surface.addEventListener('touchmove', onTouchMove, touchOpts)
  surface.addEventListener('touchend', onTouchEnd, touchOpts)
  surface.addEventListener('touchcancel', onTouchCancel, touchOpts)

  exposeFisheyeDebug()

  return () => {
    shutdown()
    reduceMq.removeEventListener('change', onReduceChange)
    document.documentElement.removeEventListener('mouseleave', onDocumentMouseLeave)
    document.documentElement.removeEventListener('mouseenter', onDocumentMouseEnter)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    surface.removeEventListener('touchstart', onTouchStart)
    surface.removeEventListener('touchmove', onTouchMove)
    surface.removeEventListener('touchend', onTouchEnd)
    surface.removeEventListener('touchcancel', onTouchCancel)
    gridCanvas.remove()
    // Always drop the filter: a link click can tear down mid-press, when applyPresence keeps it on.
    for (const el of surfaces) el.style.filter = ''
  }
}