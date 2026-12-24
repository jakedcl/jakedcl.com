'use client'

import dynamic from 'next/dynamic'
import {memo, useCallback, useEffect, useRef, useState, type CSSProperties} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {PHOTO_MAP_LABELS as mapLabels} from '@/lib/labels'
import {photoPosition, photoTileImage} from '@/lib/photo'
import type {PhotoLocation} from '@/lib/photoLocation'
import type {GalleryLabels} from './ProjectGallery'
import PhotoLightbox from './PhotoLightbox'
import styles from './PhotosGallery.module.css'

type Maps = typeof import('./PhotoMaps')

/**
 * Draws nothing. Rendered on the server, it makes the page ask for the map code right away instead
 * of after the page has started. Both must share this one import, or the browser loads an extra file.
 */
let importMaps!: () => Promise<Maps>
const MapCodePreload = dynamic(importMaps = () => import('./PhotoMaps'))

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
  const [mapSelection, setMapSelection] = useState<GalleryPhoto[] | null>(null)
  const hasLocations = photos.some((photo) => photo.location)
  const [showMap, setShowMap] = useState(hasLocations)
  // Well over a thousand tiles: not before they are asked for, and kept from then on.
  const [gridOpened, setGridOpened] = useState(!hasLocations)
  if (!showMap && !gridOpened) setGridOpened(true)
  const [photosOn, setPhotosOn] = useState(true)
  const [heatmapOn, setHeatmapOn] = useState(true)
  // Not next/dynamic: React holds a loading state for 300ms, even when the map code is already here.
  const [maps, setMaps] = useState<Maps | 'failed' | null>(null)
  const [mapUnavailable, setMapUnavailable] = useState(false)
  const [mapFocus, setMapFocus] = useState<PhotoLocation | null>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const mapViewButton = useRef<HTMLButtonElement>(null)
  const grid = useRef<HTMLUListElement>(null)
  const gridOpener = useRef<HTMLButtonElement | null>(null)
  const gridReturn = useRef<{opener: HTMLButtonElement | null; scrollTop: number} | null>(null)
  const openPhoto = useCallback((index: number, visibleIndexes: number[]) => {
    const position = visibleIndexes.indexOf(index)
    setMapSelection(position < 0 ? [photos[index]] : visibleIndexes.map((item) => photos[item]))
    setOpenIndex(Math.max(0, position))
  }, [photos])
  const openFromGrid = useCallback((index: number, opener: HTMLButtonElement) => {
    gridOpener.current = opener
    setMapSelection(null)
    setOpenIndex(index)
  }, [])
  useEffect(() => (!showMap && grid.current ? loadTilesNearScreen(grid.current, photos) : undefined), [photos, showMap])

  // Without WebGL there is no map: the grid stays, and a note takes the place of the switch.
  const onMapUnavailable = useCallback(() => {
    setMapUnavailable(true)
    setShowMap(false)
  }, [])

  const loadMaps = useCallback(() => {
    if (typeof WebGL2RenderingContext === 'undefined') {
      queueMicrotask(onMapUnavailable)
      return
    }
    importMaps().then(
      (loaded) => setMaps(loaded),
      () => setMaps('failed'),
    )
  }, [onMapUnavailable])

  const viewerPhotos = mapSelection ?? photos
  const location = openIndex === null ? undefined : viewerPhotos[openIndex]?.location

  useEffect(() => {
    if (location || (hasLocations && showMap)) loadMaps()
  }, [hasLocations, location, loadMaps, showMap])

  useEffect(() => {
    if (showMap) {
      window.scrollTo({top: 0, behavior: 'instant'})
      // Not when the page opens on the map: nobody pressed anything yet.
      if (gridReturn.current) backButton.current?.focus({preventScroll: true})
    } else if (gridReturn.current) {
      const {opener, scrollTop} = gridReturn.current
      gridReturn.current = null
      window.scrollTo({top: scrollTop, behavior: 'instant'})
      // The page opens on the map, so there may be nothing to go back to.
      const back = opener ?? mapViewButton.current
      back?.focus({preventScroll: true})
    }
  }, [showMap])

  if (photos.length === 0) return null

  function closeMap() {
    gridReturn.current ??= {opener: null, scrollTop: 0}
    setShowMap(false)
  }

  const PhotoMap = hasLocations && maps && maps !== 'failed' ? maps.PhotoMap : null

  function openMap(point: PhotoLocation | null, opener: HTMLButtonElement | null) {
    if (!showMap) {
      gridReturn.current = {opener, scrollTop: window.scrollY}
      setPhotosOn(true)
      setHeatmapOn(true)
    }
    setOpenIndex(null)
    setMapFocus(point && {...point}) // A new object, so the same place can be shown again.
    setShowMap(true)
    loadMaps()
  }

  return (
    <>
      {hasLocations && typeof window === 'undefined' && <MapCodePreload />}
      {gridOpened && <section aria-label={labels.ariaLabel || undefined} className={styles.stage} hidden={showMap}>
        {mapUnavailable ? (
          <p className={`${styles.mapNote} ${styles.mapIsland}`} role="status">{mapLabels.unavailableNote}</p>
        ) : (
          <button
            ref={mapViewButton}
            type="button"
            className={`${styles.viewButton} ${styles.mapIsland}`}
            onPointerEnter={loadMaps}
            onFocus={loadMaps}
            onClick={(event) => openMap(null, event.currentTarget)}
          >
            <span aria-hidden>⌖</span> Map view
          </button>
        )}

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
      </section>}

      {showMap && (
        <section
          className={`${styles.mapView} photo-map-view`}
          aria-label="Photo map"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) closeMap()
          }}
        >
          <div className={styles.mapControls}>
            <button
              ref={backButton}
              type="button"
              className={styles.viewButton}
              onClick={closeMap}
            >
              <span aria-hidden>▦</span> Grid view
            </button>
            {PhotoMap && (
              <div role="group" aria-label={mapLabels.layersAriaLabel} className={styles.mapLayers}>
                <label>
                  <input
                    type="checkbox"
                    checked={photosOn}
                    onChange={({currentTarget}) => {
                      setPhotosOn(currentTarget.checked)
                      currentTarget.focus()
                    }}
                  />
                  {mapLabels.photosLayerLabel}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={heatmapOn}
                    onChange={({currentTarget}) => setHeatmapOn(currentTarget.checked)}
                  />
                  {mapLabels.heatmapLayerLabel}
                </label>
              </div>
            )}
          </div>
          {PhotoMap ? (
            <PhotoMap
              photos={photos}
              focus={mapFocus}
              onOpen={openPhoto}
              photosOn={photosOn}
              heatmapOn={heatmapOn}
              onRequestPhotosOn={() => setPhotosOn(true)}
              onUnavailable={onMapUnavailable}
            />
          ) : (
            <p className={styles.mapPlaceholder} role="status">
              {!hasLocations
                ? 'No photos with a location yet.'
                : maps === 'failed' ? 'The map could not load.' : 'Loading map…'}
            </p>
          )}
        </section>
      )}

      <PhotoLightbox
        photos={viewerPhotos}
        index={openIndex}
        onClose={() => setOpenIndex(null)}
        onIndexChange={setOpenIndex}
        labels={{
          previousLabel: labels.previousLabel || 'Previous photo',
          nextLabel: labels.nextLabel || 'Next photo',
          closeLabel: labels.closeLabel || 'Close photo',
        }}
        galleryMode
        footer={location && !mapUnavailable && maps && maps !== 'failed' && (
          <maps.PhotoMiniMap location={location} onOpen={() => openMap(location, gridOpener.current)} />
        )}
      />
    </>
  )
}
