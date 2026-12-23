import type {Map as MapLibreMap} from 'maplibre-gl'

import type {GalleryPhoto} from '@/lib/content'
import {facingTest, longitudeNear, type GroupLevel, type PhotoGroup, type Point} from '@/lib/photoMapView'
import {sanityCdnImageSrc} from '@/lib/safeWeb'

/** 2× retina square thumb for map pins */
const THUMB_PX = 160
/** Pins this far outside the map are ready before they slide in. */
const MARGIN_PX = 80
const MOVE_MS = 420
const LEAVE_MS = 260
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'

type PinClasses = Record<'pin' | 'pinFace' | 'pinPhoto' | 'pinCount' | 'pinLit' | 'pinSelected' | 'pinFar' | 'pinLoaded', string>

type Pin = {
  group: PhotoGroup
  element: HTMLButtonElement
  face: HTMLElement
  count: HTMLElement
  from: Point
  movedAt: number
  /** Where a pin that joins another group ends up. */
  leavingTo: Point | null
  leaving: Animation | null
  far: boolean
}

export type PhotoPins = {
  /** Shows the groups in view. Pins that stay keep their element, focus and photo. */
  sync: (level: GroupLevel) => void
  /** Puts every pin on its spot for the current camera. */
  place: () => void
  highlight: (index: number | null) => void
  select: (index: number | null) => void
  photosReady: () => Promise<unknown>
  destroy: () => void
}

/** Photo pins as real buttons over the map, moved with transforms only. */
export function createPhotoPins(map: MapLibreMap, {photos, classes, layer, onPress, reducedMotion}: {
  photos: GalleryPhoto[]
  classes: PinClasses
  layer: HTMLElement
  onPress: (group: PhotoGroup) => void
  reducedMotion: () => boolean
}): PhotoPins {
  const pins = new Map<number, Pin>()
  let level: GroupLevel | null = null
  let highlighted: number | null = null
  let selected: number | null = null
  let frame = 0
  let camera = ''

  function createPin(group: PhotoGroup): Pin {
    const photo = photos[group.cover]
    const element = document.createElement('button')
    element.type = 'button'
    element.className = classes.pin
    const face = document.createElement('span')
    face.className = classes.pinFace
    if (photo.color) face.style.backgroundColor = photo.color
    const image = document.createElement('img')
    image.className = classes.pinPhoto
    image.alt = ''
    image.draggable = false
    image.addEventListener('load', () => image.classList.add(classes.pinLoaded), {once: true})
    image.src = sanityCdnImageSrc(photo.url, THUMB_PX, 75, {height: THUMB_PX, fit: 'crop'})
    const count = document.createElement('span')
    count.className = classes.pinCount
    face.append(image, count)
    element.append(face)
    const pin: Pin = {
      group, element, face, count, from: group.point, movedAt: -Infinity, leavingTo: null, leaving: null, far: false,
    }
    element.addEventListener('click', () => onPress(pin.group))
    // Two quick presses on a pin are not a double-click zoom.
    element.addEventListener('dblclick', (event) => event.stopPropagation())
    return pin
  }

  function label(pin: Pin) {
    const {cover, members, point} = pin.group
    const total = members.length
    const photo = photos[cover]
    const name = total > 1 ? `${total} photos` : photo.alt || photo.caption || `Photo ${cover + 1}`
    pin.element.setAttribute('aria-label', name)
    pin.element.title = name
    pin.element.dataset.size = total >= 50 ? 'l' : total > 1 ? 'm' : 's'
    // Southern pins overlap the ones behind them.
    pin.element.style.zIndex = String(Math.round((90 - point[1]) * 50))
    pin.count.textContent = total > 1 ? String(total) : ''
  }

  /** Where the pin is right now, part of the way there while it moves. */
  function position(pin: Pin, now: number): Point {
    const to = pin.leavingTo ?? pin.group.point
    const progress = (now - pin.movedAt) / MOVE_MS
    if (progress >= 1) return to
    const eased = 1 - (1 - Math.max(0, progress)) ** 4
    return [
      pin.from[0] + (longitudeNear(to[0], pin.from[0]) - pin.from[0]) * eased,
      pin.from[1] + (to[1] - pin.from[1]) * eased,
    ]
  }

  function moveFrom(pin: Pin, from: Point, now: number) {
    pin.from = from
    pin.movedAt = reducedMotion() ? -Infinity : now
  }

  function place() {
    const now = performance.now()
    const {lng, lat} = map.getCenter()
    const zoom = map.getZoom()
    const faces = facingTest([lng, lat], zoom, map.getCanvas().clientHeight)
    // Whole pixels keep a still pin sharp; a moving one needs the fractions.
    const settled = camera === `${lng} ${lat} ${zoom}`
    camera = `${lng} ${lat} ${zoom}`
    for (const pin of pins.values()) {
      const at = position(pin, now)
      const {x, y} = map.project([longitudeNear(at[0], lng), at[1]])
      pin.element.style.transform = settled && now - pin.movedAt > MOVE_MS
        ? `translate(${Math.round(x)}px, ${Math.round(y)}px)`
        : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`
      const far = !faces(pin.group.vector)
      if (far !== pin.far) {
        pin.far = far
        pin.element.classList.toggle(classes.pinFar, far)
      }
    }
  }

  /** Runs only while pins move by themselves; the map's own frames call place(). */
  function animate() {
    frame = 0
    place()
    const now = performance.now()
    if ([...pins.values()].some(({movedAt}) => now - movedAt <= MOVE_MS + 50)) frame = requestAnimationFrame(animate)
  }

  function enter(pin: Pin) {
    if (reducedMotion()) return
    pin.face.animate(
      [{opacity: 0, transform: 'scale(0.6)'}, {opacity: 1, transform: 'none'}],
      {duration: MOVE_MS, easing: EASE_OUT},
    )
  }

  function drop(cover: number, pin: Pin) {
    pin.element.remove()
    if (pins.get(cover) === pin) pins.delete(cover)
  }

  function leave(cover: number, pin: Pin, joined: PhotoGroup | undefined, now: number) {
    if (reducedMotion()) return drop(cover, pin)
    if (joined) {
      moveFrom(pin, position(pin, now), now)
      pin.leavingTo = joined.point
    }
    pin.element.tabIndex = -1
    pin.element.ariaHidden = 'true'
    pin.leaving = pin.face.animate(
      [{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'scale(0.6)'}],
      {duration: LEAVE_MS, easing: 'ease-in', fill: 'forwards'},
    )
    pin.leaving.onfinish = () => drop(cover, pin)
  }

  function mark() {
    const lit = highlighted === null ? undefined : level?.coverOf.get(highlighted)
    const chosen = selected === null ? undefined : level?.coverOf.get(selected)
    for (const [cover, {element}] of pins) {
      element.classList.toggle(classes.pinLit, cover === lit)
      element.classList.toggle(classes.pinSelected, cover === chosen)
    }
  }

  function sync(next: GroupLevel) {
    const now = performance.now()
    const before = level
    level = next
    const {lng, lat} = map.getCenter()
    const {clientWidth: width, clientHeight: height} = map.getCanvas()
    const faces = facingTest([lng, lat], map.getZoom(), height)

    const wanted = new Map<number, {group: PhotoGroup; inside: boolean}>()
    for (const group of next.groups) {
      if (!faces(group.vector)) continue
      const {x, y} = map.project([longitudeNear(group.point[0], lng), group.point[1]])
      if (x < -MARGIN_PX || y < -MARGIN_PX || x > width + MARGIN_PX || y > height + MARGIN_PX) continue
      wanted.set(group.cover, {group, inside: x >= 0 && y >= 0 && x <= width && y <= height})
    }

    const changed = before !== null && before !== next
    const groupOf = (index: number) => {
      const cover = next.coverOf.get(index)
      return cover === undefined ? undefined : wanted.get(cover)?.group
    }
    let focusNext: number | null = null
    for (const [cover, pin] of pins) {
      if (wanted.has(cover) || pin.leaving) continue
      const joined = changed ? groupOf(cover) : undefined
      if (pin.element === document.activeElement) {
        // A focused pin out of view waits for its focus to move on.
        if (!joined) continue
        focusNext = joined.cover
      }
      leave(cover, pin, joined, now)
    }

    // New pins start where the group they come out of was.
    const origins = new Map([...wanted.keys()].filter((cover) => !pins.has(cover)).map((cover) => {
      const parent = changed ? before.coverOf.get(cover) : undefined
      const pin = parent === undefined ? undefined : pins.get(parent)
      return [cover, pin && position(pin, now)] as const
    }))

    for (const [cover, {group, inside}] of wanted) {
      let pin = pins.get(cover)
      if (!pin) {
        pin = createPin(group)
        pins.set(cover, pin)
        label(pin)
        const origin = origins.get(cover)
        if (origin) moveFrom(pin, origin, now)
        layer.append(pin.element)
        enter(pin)
      } else {
        const here = position(pin, now)
        if (pin.leaving) {
          pin.leaving.onfinish = null
          pin.leaving.cancel()
          pin.leaving = null
          pin.leavingTo = null
          pin.element.ariaHidden = null
          moveFrom(pin, here, now)
        }
        if (pin.group !== group) {
          pin.group = group
          moveFrom(pin, here, now)
          label(pin)
        }
      }
      pin.element.tabIndex = inside ? 0 : -1
    }

    mark()
    if (focusNext !== null) pins.get(focusNext)?.element.focus({preventScroll: true})
    frame ||= requestAnimationFrame(animate)
    place()
  }

  return {
    sync,
    place,
    highlight(index) {
      highlighted = index
      mark()
    },
    select(index) {
      selected = index
      mark()
    },
    photosReady: () => Promise.allSettled([...layer.querySelectorAll('img')].map((image) => image.decode())),
    destroy() {
      cancelAnimationFrame(frame)
      pins.clear()
      layer.replaceChildren()
    },
  }
}
