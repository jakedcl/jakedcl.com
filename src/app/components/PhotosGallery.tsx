'use client'

import {memo, useCallback, useEffect, useRef, useState, type CSSProperties} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {photoPosition, photoTileImage} from '@/lib/photo'
import type {PhotoLocation} from '@/lib/photoLocation'
import type {GalleryLabels} from './ProjectGallery'
import PhotoLightbox from './PhotoLightbox'
import styles from './PhotosGallery.module.css'

type Maps = typeof import('./PhotoMaps')

/** Grid rows per column width. Must match `--rows-per-column` in PhotosGallery.module.css. */
const ROWS_PER_COLUMN = 12
/** Columns are about 105 to 215px wide. */
const TILE_SIZES = '(min-width: 1700px) 200px, (min-width: 480px) 160px, 33vw'

/** The page itself carries these thumbnails, about the first two screens. The rest load near the screen. */
const TILES_IN_PAGE = 64
/** About one screen of thumbnails, so photos passed in a fast scroll hold up the next screen only briefly. */
const LOADS_AT_ONCE = 40

/**
 * Loads thumbnails within one and a half screens, nearest first, a limited number at a time.
 * `loading="lazy"` alone requests every photo a fast scroll passes and never drops one, so the
 * photos on screen waited behind hundreds of others.
 */
function loadTilesNearScreen(list: HTMLUListElement, photos: GalleryPhoto[]) {
  const waiting = new Map<Element, GalleryPhoto>()
  const tiles = new Map<Element, GalleryPhoto>()
  let loading = 0
  let frame = 0

  const distance = (tile: Element) => {
    const {top, bottom} = tile.getBoundingClientRect()
    return Math.max(top - window.innerHeight, -bottom, 0)
  }
  const loadNext = () => {
    frame = 0
    const free = LOADS_AT_ONCE - loading
    if (free <= 0 || waiting.size === 0) return
    let next = [...waiting.keys()]
    if (next.length > free) {
      const far = new Map(next.map((tile) => [tile, distance(tile)]))
      next = next.sort((a, b) => far.get(a)! - far.get(b)!).slice(0, free)
    }
    for (const tile of next) {
      const photo = waiting.get(tile)
      const image = tile.querySelector('img')
      waiting.delete(tile)
      observer.unobserve(tile)
      if (!photo || !image) continue
      loading += 1
      const done = () => {
        image.removeEventListener('load', done)
        image.removeEventListener('error', done)
        loading -= 1
        queueLoad()
      }
      image.addEventListener('load', done)
      image.addEventListener('error', done)
      const {srcSet, src} = photoTileImage(photo)
      image.srcset = srcSet
      image.src = src
    }
  }

  /** Once a frame at most: measuring after every loaded photo would make scrolling stutter. */
  const queueLoad = () => {
    frame ||= requestAnimationFrame(loadNext)
  }

  const observer = new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) {
      const photo = tiles.get(target)
      if (isIntersecting && photo) waiting.set(target, photo)
      else waiting.delete(target)
    }
    queueLoad()
  }, {rootMargin: '150% 0px'})

  photos.forEach((photo, index) => {
    const tile = list.children[index]
    if (!tile || tile.querySelector('img')?.hasAttribute('src')) return
    tiles.set(tile, photo)
    observer.observe(tile)
  })
  return () => {
    cancelAnimationFrame(frame)
    waiting.clear()
    observer.disconnect()
  }
}

/** Memoized: opening a photo or the map must not re-render well over a thousand tiles. */
const PhotoTile = memo(function PhotoTile({
  photo,
  index,
  label,
  onOpen,
}: {
  photo: GalleryPhoto
  index: number
  label: string
  onOpen: (index: number, opener: HTMLButtonElement) => void
}) {
  const ratio = (photo.height || 1) / (photo.width || 1)
  return (
    <li
      className={styles.masonryItem}
      style={{'--rows': Math.max(1, Math.round(ratio * ROWS_PER_COLUMN))} as CSSProperties}
    >
      <button
        type="button"
        className={styles.tile}
        style={{backgroundColor: photo.color}}
        aria-label={label}
        onClick={(event) => onOpen(index, event.currentTarget)}
      >
        {/* Plain img: next/image writes about a dozen srcset entries per photo, megabytes of HTML here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          loading={index < 12 ? 'eager' : index < TILES_IN_PAGE ? 'lazy' : undefined}
          decoding="async"
          sizes={TILE_SIZES}
          {...(index < TILES_IN_PAGE ? photoTileImage(photo) : null)}
          alt=""
          className={styles.tileImage}
          style={{objectPosition: photoPosition(photo)}}
        />
      </button>
    </li>
  )
})

export default function PhotosGallery({photos, labels}: {photos: GalleryPhoto[]; labels: GalleryLabels}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [showMap, setShowMap] = useState(false)
  // Not next/dynamic: React holds a loading state for 300ms, even when the map code is already here.
  const [maps, setMaps] = useState<Maps | 'failed' | null>(null)
  const [mapFocus, setMapFocus] = useState<PhotoLocation | null>(null)
  const mapButton = useRef<HTMLButtonElement>(null)
  const grid = useRef<HTMLUListElement>(null)
  const mapDialog = useRef<HTMLDialogElement>(null)
  const gridOpener = useRef<HTMLButtonElement | null>(null)
  const mapOpener = useRef<HTMLButtonElement | null>(null)
  const openPhoto = useCallback((index: number) => setOpenIndex(index), [])
  const openFromGrid = useCallback((index: number, opener: HTMLButtonElement) => {
    gridOpener.current = opener
    setOpenIndex(index)
  }, [])
  useEffect(() => (grid.current ? loadTilesNearScreen(grid.current, photos) : undefined), [photos])

  const loadMaps = useCallback(() => {
    import('./PhotoMaps').then(
      (loaded) => setMaps(loaded),
      () => setMaps('failed'),
    )
  }, [])

  const hasLocations = photos.some((photo) => photo.location)
  const location = openIndex === null ? undefined : photos[openIndex]?.location

  useEffect(() => {
    if (location) loadMaps()
  }, [location, loadMaps])

  // The map covers the sidebar too, so its button is told where the grid's button is.
  const alignBackToGrid = useCallback(() => {
    if (!mapButton.current) return
    mapDialog.current?.style.setProperty('--map-button-left', `${mapButton.current.getBoundingClientRect().left}px`)
  }, [])

  useEffect(() => {
    if (!showMap) return
    window.addEventListener('resize', alignBackToGrid)
    return () => window.removeEventListener('resize', alignBackToGrid)
  }, [showMap, alignBackToGrid])

  if (photos.length === 0) return null

  function openMap(point: PhotoLocation | null, opener: HTMLButtonElement | null) {
    const dialog = mapDialog.current
    if (dialog && !dialog.open) {
      mapOpener.current = opener
      alignBackToGrid()
      dialog.showModal()
    }
    setOpenIndex(null)
    setMapFocus(point)
    setShowMap(true)
    loadMaps()
  }

  return (
    <section aria-label={labels.ariaLabel || undefined}>
      <div className={styles.stage}>
        <button
          ref={mapButton}
          type="button"
          className={`${styles.viewButton} ${styles.floating} ${styles.viewSwitch} ${styles.mapIsland}`}
          aria-haspopup="dialog"
          onPointerEnter={loadMaps}
          onFocus={loadMaps}
          onClick={(event) => openMap(null, event.currentTarget)}
        >
          <span aria-hidden>⌖</span> Map view
        </button>

        <div className={styles.gallery}>
          <ul ref={grid} className={styles.masonry}>
            {photos.map((photo, index) => (
              <PhotoTile
                key={photo.id}
                photo={photo}
                index={index}
                label={`${labels.openPhotoLabel || 'View photo'}: ${photo.alt || photo.caption || index + 1}`}
                onOpen={openFromGrid}
              />
            ))}
          </ul>
        </div>
      </div>

      <dialog
        ref={mapDialog}
        className={styles.mapDialog}
        aria-label="Photo map"
        onClose={() => {
          setShowMap(false)
          mapOpener.current?.focus({preventScroll: true})
        }}
      >
        <button
          type="button"
          className={`${styles.viewButton} ${styles.floating} ${styles.viewSwitch} ${styles.backToGrid}`}
          onClick={() => mapDialog.current?.close()}
        >
          <span aria-hidden>▦</span> Back to grid
        </button>
        {showMap && (hasLocations && maps && maps !== 'failed' ? (
          <maps.PhotoMap photos={photos} focus={mapFocus} onOpen={openPhoto} />
        ) : (
          <p className={styles.mapPlaceholder} role="status">
            {!hasLocations
              ? 'No photos with a location yet.'
              : maps === 'failed' ? 'The map could not load.' : 'Loading map…'}
          </p>
        ))}
      </dialog>

      <PhotoLightbox
        photos={photos}
        index={openIndex}
        onClose={() => setOpenIndex(null)}
        onIndexChange={setOpenIndex}
        labels={{
          previousLabel: labels.previousLabel || 'Previous photo',
          nextLabel: labels.nextLabel || 'Next photo',
          closeLabel: labels.closeLabel || 'Close photo',
        }}
        galleryMode
       
        footer={location && maps && maps !== 'failed' && (
          <maps.PhotoMiniMap location={location} onOpen={() => openMap(location, gridOpener.current)} />
        )}
      />
    </section>
  )
}
