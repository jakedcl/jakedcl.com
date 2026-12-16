/** Subtle pointer fisheye via SVG feDisplacementMap (experimental). */

const MAP_DOWNSCALE = 0.14
const MIN_MAP = 56
const RADIUS_PX = 132
const MAGNIFY = 0.4
const OFFSET_GAIN = 2
const DISP_SCALE = 32

type Point = { x: number; y: number }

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

  let touchActive = false
  let pointer: Point = { x: -9999, y: -9999 }
  let mapW = 0
  let mapH = 0
  let surfW = 0
  let surfH = 0
  let dirty = false
  let filterOn = false
  let raf = 0
  let dataUrl = ''

  function enabled(): boolean {
    return !reduceMq.matches
  }

  function sizeMapFor(surface: HTMLElement) {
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

  function applyFilter(on: boolean) {
    if (filterOn === on) return
    filterOn = on
    for (const el of surfaces) {
      el.style.filter = on ? filterUrl : ''
    }
  }

  function paintFlat() {
    ctx.fillStyle = 'rgb(128,128,0)'
    ctx.fillRect(0, 0, mapW, mapH)
  }

  function paintBulge(surface: HTMLElement) {
    const rect = surface.getBoundingClientRect()
    const w = Math.max(rect.width, 1)
    const h = Math.max(rect.height, 1)
    const localX = pointer.x - rect.left
    const localY = pointer.y - rect.top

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
        const dx = sx - localX
        const dy = sy - localY
        const dist = Math.hypot(dx, dy)
        let r = 128
        let g = 128
        if (dist > 0.5 && dist < radius) {
          const t = 1 - dist / radius
          const ease = t * t * (3 - 2 * t)
          const pull = 1 - ease * magnify
          const srcX = localX + dx * pull
          const srcY = localY + dy * pull
          const offsetX = (srcX - sx) * gain
          const offsetY = (srcY - sy) * gain
          r = Math.round(Math.max(0, Math.min(255, 128 + offsetX)))
          g = Math.round(Math.max(0, Math.min(255, 128 + offsetY)))
        }
        const idx = (j * mapW + i) * 4
        data[idx] = r
        data[idx + 1] = g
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

  function shouldDistort(): boolean {
    if (!enabled()) return false
    if (fineMq.matches) return pointer.x > -9000
    return touchActive
  }

  function commit() {
    raf = 0
    if (!dirty || !surfaces[0]) return
    dirty = false

    if (!shouldDistort()) {
      applyFilter(false)
      return
    }

    const surface = surfaces[0]
    sizeMapFor(surface)
    paintBulge(surface)
    syncFeImage()
    applyFilter(true)
  }

  function schedule() {
    dirty = true
    if (raf) return
    raf = requestAnimationFrame(commit)
  }

  function onPointerMove(e: PointerEvent) {
    if (reduceMq.matches) return
    if (fineMq.matches) {
      pointer = { x: e.clientX, y: e.clientY }
      schedule()
      return
    }
    if (e.pointerType === 'touch' && touchActive) {
      pointer = { x: e.clientX, y: e.clientY }
      schedule()
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (reduceMq.matches) return
    if (!fineMq.matches && e.pointerType === 'touch') {
      touchActive = true
      pointer = { x: e.clientX, y: e.clientY }
      schedule()
    }
  }

  function endTouch(e?: PointerEvent) {
    if (e && e.pointerType !== 'touch') return
    if (!touchActive) return
    touchActive = false
    pointer = { x: -9999, y: -9999 }
    applyFilter(false)
  }

  function onPointerUp(e: PointerEvent) {
    if (fineMq.matches) return
    endTouch(e)
  }

  function onReduceChange() {
    if (reduceMq.matches) {
      touchActive = false
      pointer = { x: -9999, y: -9999 }
      applyFilter(false)
    }
  }

  function onResize() {
    dirty = true
    schedule()
  }

  function boot() {
    if (!enabled() || !surfaces[0]) {
      applyFilter(false)
      return
    }
    sizeMapFor(surfaces[0])
    paintFlat()
    syncFeImage()
    pointer = fineMq.matches ? { x: -9999, y: -9999 } : pointer
  }

  boot()
  reduceMq.addEventListener('change', onReduceChange)
  fineMq.addEventListener('change', () => {
    endTouch()
    schedule()
  })
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })

  return () => {
    if (raf) cancelAnimationFrame(raf)
    reduceMq.removeEventListener('change', onReduceChange)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    applyFilter(false)
  }
}

export const POINTER_FISHEYE_DISP_SCALE = DISP_SCALE