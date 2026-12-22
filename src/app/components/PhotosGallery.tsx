'use client'

import dynamic from 'next/dynamic'
import {memo, useCallback, useRef, useState, type CSSProperties} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {photoPosition} from '@/lib/photo'
import type {PhotoLocation} from '@/lib/photoLocation'
import {sanityCdnImageSrc} from '@/lib/safeWeb'
import type {GalleryLabels} from './ProjectGallery'
import PhotoLightbox from './PhotoLightbox'
import styles from './PhotosGallery.module.css'

const PhotoMap = dynamic(() => import('./PhotoMaps').then((maps) => maps.PhotoMap), {
  ssr: false,
  loading: () => <p className={styles.mapPlaceholder} role="status">Loading map…</p>,
})
const PhotoMiniMap = dynamic(() => import('./PhotoMaps').then((maps) => maps.PhotoMiniMap), {ssr: false})

/** Grid rows per column width. Must match `--rows-per-column` in PhotosGallery.module.css. */
const ROWS_PER_COLUMN = 12
/** Columns are about 105 to 220px wide, so these cover 1x to 3x screens without a long srcset per photo. */
const TILE_WIDTHS = [240, 360, 480, 640]
const TILE_SIZES = '(min-width: 900px) 190px, (min-width: 480px) 25vw, 34vw'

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
        aria-label={label}
        onClick={(event) => onOpen(index, event.currentTarget)}
      >
        {/* Plain img: next/image writes about a dozen srcset entries per photo, megabytes of HTML here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          loading={index < 12 ? 'eager' : 'lazy'}
          decoding="async"
          sizes={TILE_SIZES}
          srcSet={TILE_WIDTHS.map((width) => `${sanityCdnImageSrc(photo.url, width, 75)} ${width}w`).join(', ')}
          src={sanityCdnImageSrc(photo.url, TILE_WIDTHS[1], 75)}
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
  const [mapFocus, setMapFocus] = useState<PhotoLocation | null>(null)
  const mapDialog = useRef<HTMLDialogElement>(null)
  const gridOpener = useRef<HTMLButtonElement | null>(null)
  const mapOpener = useRef<HTMLButtonElement | null>(null)
  const openPhoto = useCallback((index: number) => setOpenIndex(index), [])
  const openFromGrid = useCallback((index: number, opener: HTMLButtonElement) => {
    gridOpener.current = opener
    setOpenIndex(index)
  }, [])
  const hasLocations = photos.some((photo) => photo.location)
  const location = openIndex === null ? undefined : photos[openIndex]?.location

  if (photos.length === 0) return null

  function openMap(point: PhotoLocation | null, opener: HTMLButtonElement | null) {
    const dialog = mapDialog.current
    if (dialog && !dialog.open) {
      mapOpener.current = opener
      dialog.showModal()
    }
    setOpenIndex(null)
    setMapFocus(point)
    setShowMap(true)
  }

  return (
    <section aria-label={labels.ariaLabel || undefined}>
      <div className={styles.stage}>
        <button
          type="button"
          className={`${styles.viewButton} ${styles.floating} ${styles.mapIsland}`}
          aria-haspopup="dialog"
          onClick={(event) => openMap(null, event.currentTarget)}
        >
          <span aria-hidden>⌖</span> Map view
        </button>

        <div className={styles.gallery}>
          <ul className={styles.masonry}>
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
          className={`${styles.viewButton} ${styles.floating} ${styles.backToGrid}`}
          onClick={() => mapDialog.current?.close()}
        >
          <span aria-hidden>▦</span> Back to grid
        </button>
        {showMap && (hasLocations ? (
          <PhotoMap photos={photos} focus={mapFocus} onOpen={openPhoto} />
        ) : (
          <p className={styles.mapPlaceholder} role="status">No photos with a location yet.</p>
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
        footer={location && <PhotoMiniMap location={location} onOpen={() => openMap(location, gridOpener.current)} />}
      />
    </section>
  )
}
