import type {Map as MapLibreMap} from 'maplibre-gl'

const IDLE_MS = 3000
const DEGREES_PER_SECOND = 4
/** The turn starts gently over this time. */
const RAMP_MS = 2000

/** Camera moves made by the spin carry this mark, so other listeners can skip them. */
const SPIN_MARK = {spin: true}
export const isSpin = (event: object) => 'spin' in event

/**
 * Turns the globe slowly while nobody uses the map. Any press, scroll, key or focus change in
 * `root` stops it, and it waits while a control or a photo is pointed at.
 */
export function attachIdleSpin(map: MapLibreMap, root: HTMLElement, {canSpin, onStop}: {
  canSpin: () => boolean
  onStop: () => void
}): () => void {
  let timer = 0
  let frame = 0

  const stop = () => {
    if (!frame) return
    cancelAnimationFrame(frame)
    frame = 0
    onStop()
  }
  const rest = () => {
    stop()
    clearTimeout(timer)
    if (!document.hidden) timer = window.setTimeout(start, IDLE_MS)
  }
  const start = () => {
    if (map.isMoving() || !canSpin()) return
    if (root.querySelector(':is(button, a, label):hover') || document.querySelector('dialog[open]')) return rest()
    const startedAt = performance.now()
    let last = startedAt
    const turn = (now: number) => {
      const elapsed = Math.min(50, now - last)
      last = now
      const speed = DEGREES_PER_SECOND * Math.min(1, (now - startedAt) / RAMP_MS)
      const {lng, lat} = map.getCenter()
      frame = requestAnimationFrame(turn)
      map.jumpTo({center: [lng - speed * elapsed / 1000, lat]}, SPIN_MARK)
    }
    frame = requestAnimationFrame(turn)
  }
  const onPointerOver = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest('button, a, label')) rest()
  }
  const onMoveEnd = (event: object) => {
    if (!isSpin(event)) rest()
  }

  const events = ['pointerdown', 'wheel', 'keydown', 'focusin', 'touchstart'] as const
  events.forEach((name) => root.addEventListener(name, rest, {passive: true, capture: true}))
  root.addEventListener('pointerover', onPointerOver)
  document.addEventListener('visibilitychange', rest)
  map.on('moveend', onMoveEnd)
  rest()

  return () => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    frame = 0
    events.forEach((name) => root.removeEventListener(name, rest, {capture: true}))
    root.removeEventListener('pointerover', onPointerOver)
    document.removeEventListener('visibilitychange', rest)
    map.off('moveend', onMoveEnd)
  }
}
