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
/** Cards built on each side of the visible ones, more than a fast swipe passes before the next update. */
const OVERSCAN = 12
/** Placeholders are built in blocks, this far on each side, so a long swipe has places to stop at. */
const BLOCK = 50
const BLOCK_REACH = 150

/** Memoized: only the cards that come near the screen change. */
const Card = memo(function Card({
  photo,
  index,
  position,
  total,
  width,
  near,
  place,
  chosen,
  onOpen,
  onHighlight,
  onFocusChange,
}: {
  photo: GalleryPhoto
  index: number
  position: number
  total: number
  width: number
  near: boolean
  place: string
  chosen: boolean
  onOpen: (index: number) => void
  onHighlight: (index: number | null) => void
  onFocusChange: (index: number) => void
}) {
  const name = photo.alt || photo.caption || `Photo ${index + 1}`
  return (
    <li
      aria-posinset={position + 1}
      aria-setsize={total}
      data-photo={index}
      style={{width, left: position * (width + GAP)}}
    >
      <button
        type="button"
        className={styles.clusterCard}
        style={{backgroundColor: photo.color}}
        aria-label={place ? `${name}, ${place}` : name}
        aria-current={chosen || undefined}
        onClick={() => onOpen(index)}
        onPointerEnter={() => onHighlight(index)}
        onPointerLeave={() => onHighlight(null)}
        onFocus={() => {
          onHighlight(index)
          onFocusChange(index)
        }}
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

/** The photos' colors where cards are not built yet. The row snaps to these, not to the cards. */
const Placeholders = memo(function Placeholders({photos, group, start, width}: {
  photos: GalleryPhoto[]
  group: number[]
  start: number
  width: number
}) {
  return group.slice(start, start + BLOCK).map((index, offset) => (
    <span
      key={start + offset}
      style={{width, left: (start + offset) * (width + GAP), backgroundColor: photos[index].color}}
    />
  ))
})

/** The current map view's photos. Only the ones near the scroll window are built. */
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
  const row = useRef<HTMLDivElement>(null)
  const [rowWidth, setRowWidth] = useState(0)
  // A new set of photos starts at the chosen one, or else at the beginning.
  const start = chosen === null ? 0 : Math.max(0, group.indexOf(chosen))
  const [scrollStart, setScrollStart] = useState(start)
  const [shownGroup, setShownGroup] = useState(group)
  if (group !== shownGroup) {
    setShownGroup(group)
    setScrollStart(start)
  }
  /** The photo that last had the focus. Its card stays, however far the row scrolls. */
  const [focused, setFocused] = useState<number | null>(null)
  const focusNext = useRef<number | null>(null)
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

  const step = cardWidth + GAP
  const scrolledGroup = useRef<number[] | null>(null)
  useLayoutEffect(() => {
    if (scrolledGroup.current === group || rowWidth === 0) return
    scrolledGroup.current = group
    row.current?.scrollTo({left: start * step, behavior: 'instant'})
  }, [group, rowWidth, start, step])

  // An arrow key can go to a card that was not built before.
  useLayoutEffect(() => {
    if (focusNext.current === null) return
    row.current?.querySelector<HTMLElement>(`[data-photo="${focusNext.current}"] button`)?.focus()
    focusNext.current = null
  }, [focused])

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
    const next = group[group.indexOf(Number(card.dataset.photo)) + direction]
    if (next === undefined) return
    focusNext.current = next
    setFocused(next)
  }

  // The first and last card are always there, so Tab enters the row where it always did. The
  // neighbors of the focused one are there for the next Tab.
  const focusedAt = focused === null ? -1 : group.indexOf(focused)
  const built = new Set([0, total - 1])
  if (focusedAt >= 0) [focusedAt - 1, focusedAt, focusedAt + 1].forEach((position) => built.add(position))
  for (let position = first - OVERSCAN; position < last + OVERSCAN; position++) built.add(position)
  const positions = [...built].filter((position) => position >= 0 && position < total).sort((a, b) => a - b)

  // The first and last block are always there too, so a jump to either end can stop there.
  const blocks: number[] = []
  for (let block = 0; block < total; block += BLOCK) {
    const nearby = block + BLOCK > first - BLOCK_REACH && block < last + BLOCK_REACH
    if (nearby || block === 0 || block + BLOCK >= total) blocks.push(block)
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
      <div ref={row} className={styles.clusterRow} onScroll={readPosition}>
        {rowWidth > 0 && (
          <>
            <div aria-hidden className={styles.clusterPlaceholders}>
              {blocks.map((block) => (
                <Placeholders key={block} photos={photos} group={group} start={block} width={cardWidth} />
              ))}
            </div>
            <ul style={{width: total * step - GAP, height: cardWidth * 0.75}}>
              {positions.map((position) => {
                const index = group[position]
                return (
                  <Card
                    key={photos[index].id}
                    photo={photos[index]}
                    index={index}
                    position={position}
                    total={total}
                    width={cardWidth}
                    near={position >= first - perView && position <= last + perView}
                    chosen={index === chosen}
                    place={photos[index].location?.label ?? ''}
                    onOpen={onOpen}
                    onHighlight={onHighlight}
                    onFocusChange={setFocused}
                  />
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
