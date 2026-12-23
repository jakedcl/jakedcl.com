'use client'

import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {PHOTO_MAP_LABELS as labels} from '@/lib/labels'
import {photoPosition, photoTileImage} from '@/lib/photo'
import styles from './PhotosGallery.module.css'
import useReducedMotion from './useReducedMotion'

const GAP = 8
/** About this wide, then stretched so the row fills the map. */
const CARD_WIDTH = 175
/** How much of the next card shows when there is more to scroll to. */
const PEEK = 0.35

/** Memoized: a cluster can hold well over a thousand photos, and only the ones near the screen change. */
const Card = memo(function Card({
  photo,
  index,
  width,
  near,
  place,
  chosen,
  onOpen,
  onHighlight,
}: {
  photo: GalleryPhoto
  index: number
  width: number
  near: boolean
  place: string
  chosen: boolean
  onOpen: (index: number) => void
  onHighlight: (index: number | null) => void
}) {
  const name = photo.alt || photo.caption || `Photo ${index + 1}`
  return (
    <li style={{width}}>
      <button
        type="button"
        className={styles.clusterCard}
        style={{backgroundColor: photo.color}}
        aria-label={place ? `${name}, ${place}` : name}
        aria-current={chosen || undefined}
        onClick={() => onOpen(index)}
        onPointerEnter={() => onHighlight(index)}
        onPointerLeave={() => onHighlight(null)}
        onFocus={() => onHighlight(index)}
        onBlur={() => onHighlight(null)}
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

/** The current map view's photos, with image requests limited to the scroll window. */
export default function PhotoClusterStrip({
  ref,
  photos,
  group,
  chosen,
  onOpen,
  onHighlight,
}: {
  ref: Ref<HTMLElement>
  photos: GalleryPhoto[]
  group: number[]
  /** The photo the map moved to. A second press opens it, so it stays in view. */
  chosen: number | null
  onOpen: (index: number) => void
  /** The photo being pointed at or focused, so the map can light up its pin. */
  onHighlight: (index: number | null) => void
}) {
  const row = useRef<HTMLUListElement>(null)
  const [rowWidth, setRowWidth] = useState(0)
  const [scrollStart, setScrollStart] = useState(0)
  const reducedMotion = useReducedMotion()

  const total = group.length
  const perView = Math.max(2, Math.round(rowWidth / CARD_WIDTH))
  const scrolls = total > perView
  const cardWidth = scrolls
    ? (rowWidth - GAP * perView) / (perView + PEEK)
    : (rowWidth - GAP * (perView - 1)) / perView
  const first = Math.min(scrollStart, Math.max(0, total - perView))
  const last = Math.min(total, first + perView)

  const readPosition = useCallback(() => {
    const list = row.current
    if (!list || cardWidth <= 0) return
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2
    setScrollStart(atEnd ? Math.max(0, total - perView) : Math.min(total - 1, Math.round(list.scrollLeft / (cardWidth + GAP))))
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

  // A new set of photos starts at the chosen one, or else at the beginning.
  const step = cardWidth + GAP
  const scrolledGroup = useRef<number[] | null>(null)
  useLayoutEffect(() => {
    if (scrolledGroup.current === group || rowWidth === 0) return
    scrolledGroup.current = group
    const position = chosen === null ? 0 : Math.max(0, group.indexOf(chosen))
    row.current?.scrollTo({left: position * step, behavior: 'instant'})
  }, [chosen, group, rowWidth, step])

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
    <section ref={ref} className={styles.clusterStrip} aria-label={labels.photosInViewLabel} onKeyDown={onKeyDown}>
      <div className={styles.clusterBar}>
        <div className={styles.clusterCount}>
          <h2 tabIndex={-1}>
            {scrolls ? `${first + 1}–${last} of ${total}` : total}
            <span className={scrolls ? 'sr-only' : undefined}> photos</span>
          </h2>
        </div>
        {scrolls ? (
          <div className={styles.clusterArrows}>
            <button
              type="button"
              className={styles.clusterArrowBtn}
              aria-label="Previous photos"
              aria-disabled={first === 0}
              onClick={() => scrollScreen(-1)}
            >
              <span aria-hidden>←</span>
            </button>
            <button
              type="button"
              className={styles.clusterArrowBtn}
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
              const near = position >= first - perView && position <= last + perView
              return (
                <Card
                  key={photos[index].id}
                  photo={photos[index]}
                  index={index}
                  width={cardWidth}
                  near={near}
                  chosen={index === chosen}
                  place={photos[index].location?.label ?? ''}
                  onOpen={onOpen}
                  onHighlight={onHighlight}
                />
              )
            })
          : null}
      </ul>
    </section>
  )
}
