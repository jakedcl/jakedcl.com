'use client'

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {photoPosition, photoTileImage} from '@/lib/photo'
import {reverseGeocodePlaceLabel, roundCoordinateKey} from '@/lib/reverseGeocode'
import styles from './PhotosGallery.module.css'
import useReducedMotion from './useReducedMotion'

const GAP = 8
/** About this wide, then stretched so the row fills the map. */
const CARD_WIDTH = 175
/** How much of the next card shows when there is more to scroll to. */
const PEEK = 0.35
/** Place names are looked up only for the cards someone stops at. */
const PLACE_DELAY_MS = 300

/** Memoized: a cluster can hold well over a thousand photos, and only the ones near the screen change. */
const Card = memo(function Card({
  photo,
  index,
  width,
  near,
  place,
  onOpen,
}: {
  photo: GalleryPhoto
  index: number
  width: number
  near: boolean
  place: string
  onOpen: (index: number) => void
}) {
  const name = photo.alt || photo.caption || `Photo ${index + 1}`
  return (
    <li style={{width}}>
      <button
        type="button"
        className={styles.clusterCard}
        style={{backgroundColor: photo.color}}
        aria-label={place ? `${name}, ${place}` : name}
        onClick={() => onOpen(index)}
      >
        {near ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...photoTileImage(photo)}
            sizes={`${Math.round(width)}px`}
            alt=""
            decoding="async"
            style={{objectPosition: photoPosition(photo)}}
          />
        ) : null}
        {place ? <span className={styles.clusterPlace}>{place}</span> : null}
      </button>
    </li>
  )
})

/** A row of the photos in one map cluster, along the bottom of the map. */
export default function PhotoClusterStrip({
  ref,
  photos,
  group,
  onOpen,
  onClose,
}: {
  ref: Ref<HTMLElement>
  photos: GalleryPhoto[]
  group: number[]
  onOpen: (index: number) => void
  onClose: () => void
}) {
  const row = useRef<HTMLUListElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [rowWidth, setRowWidth] = useState(0)
  const [first, setFirst] = useState(0)
  const [places, setPlaces] = useState<Record<string, string>>({})
  const reducedMotion = useReducedMotion()

  const total = group.length
  const perView = Math.max(2, Math.round(rowWidth / CARD_WIDTH))
  const scrolls = total > perView
  const cardWidth = scrolls
    ? (rowWidth - GAP * perView) / (perView + PEEK)
    : (rowWidth - GAP * (perView - 1)) / perView
  const last = Math.min(total, first + perView)

  const readPosition = useCallback(() => {
    const list = row.current
    if (!list || cardWidth <= 0) return
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2
    setFirst(atEnd ? Math.max(0, total - perView) : Math.min(total - 1, Math.round(list.scrollLeft / (cardWidth + GAP))))
  }, [cardWidth, perView, total])

  useLayoutEffect(() => {
    const list = row.current
    if (!list) return
    const measure = () => setRowWidth(list.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  useEffect(() => heading.current?.focus({preventScroll: true}), [])

  // Escape closes the strip only. The photo viewer is its own dialog and keeps its own Escape.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const target = event.target instanceof Element ? event.target.closest('dialog') : null
      if (target && target !== row.current?.closest('dialog')) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (rowWidth === 0) return
    let cancelled = false
    const timer = setTimeout(() => {
      // One card more than fits: the next one shows at the edge.
      for (const index of group.slice(first, last + 1)) {
        const location = photos[index].location
        if (!location || location.label) continue
        const key = roundCoordinateKey(location.lat, location.lng)
        void reverseGeocodePlaceLabel(location.lat, location.lng).then((place) => {
          if (place && !cancelled) setPlaces((known) => (known[key] === place ? known : {...known, [key]: place}))
        })
      }
    }, PLACE_DELAY_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [first, last, group, photos, rowWidth])

  const scrollScreen = (direction: number) => {
    row.current?.scrollBy({
      left: direction * perView * (cardWidth + GAP),
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!direction) return
    event.preventDefault()
    const card = event.target instanceof Element ? event.target.closest('li') : null
    if (!card) return scrollScreen(direction)
    const next = direction > 0 ? card.nextElementSibling : card.previousElementSibling
    next?.querySelector('button')?.focus()
  }

  return (
    <section ref={ref} className={styles.clusterStrip} aria-label={`${total} photos here`} onKeyDown={onKeyDown}>
      <div className={styles.clusterBar}>
        <div className={styles.clusterCount}>
          <h2 ref={heading} tabIndex={-1}>
            {scrolls ? `${first + 1}–${last} of ${total}` : total}
            <span className={scrolls ? 'sr-only' : undefined}> photos</span>
          </h2>
          <button type="button" aria-label="Close these photos" onClick={onClose}>
            <span aria-hidden>×</span>
          </button>
        </div>
        {scrolls ? (
          <div className={styles.clusterArrows}>
            <button
              type="button"
              className={`${styles.viewButton} ${styles.floating}`}
              aria-label="Previous photos"
              aria-disabled={first === 0}
              onClick={() => scrollScreen(-1)}
            >
              <span aria-hidden>←</span>
            </button>
            <button
              type="button"
              className={`${styles.viewButton} ${styles.floating}`}
              aria-label="Next photos"
              aria-disabled={last === total}
              onClick={() => scrollScreen(1)}
            >
              <span aria-hidden>→</span>
            </button>
          </div>
        ) : null}
      </div>
      <ul ref={row} className={styles.clusterRow} style={{gap: GAP}} onScroll={readPosition}>
        {rowWidth > 0
          ? group.map((index, position) => {
              const {location} = photos[index]
              const near = position >= first - perView && position <= last + perView
              const place = location && near
                ? location.label || places[roundCoordinateKey(location.lat, location.lng)] || ''
                : ''
              return (
                <Card
                  key={photos[index].id}
                  photo={photos[index]}
                  index={index}
                  width={cardWidth}
                  near={near}
                  place={place}
                  onOpen={onOpen}
                />
              )
            })
          : null}
      </ul>
    </section>
  )
}
