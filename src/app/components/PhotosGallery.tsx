'use client'

import dynamic from 'next/dynamic'
import {useCallback, useRef, useState} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {photoPosition} from '@/lib/photo'
import type {PhotoLocation} from '@/lib/photoLocation'
import type {GalleryLabels} from './ProjectGallery'
import PhotoLightbox from './PhotoLightbox'
import SanityImage from './SanityImage'
import styles from './PhotosGallery.module.css'

const PhotoMap = dynamic(() => import('./PhotoMaps').then((maps) => maps.PhotoMap), {
  ssr: false,
  loading: () => <p className={styles.mapPlaceholder} role="status">Loading map…</p>,
})
const PhotoMiniMap = dynamic(() => import('./PhotoMaps').then((maps) => maps.PhotoMiniMap), {ssr: false})

export default function PhotosGallery({photos, labels}: {photos: GalleryPhoto[]; labels: GalleryLabels}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [showMap, setShowMap] = useState(false)
  const [mapFocus, setMapFocus] = useState<PhotoLocation | null>(null)
  const mapDialog = useRef<HTMLDialogElement>(null)
  const gridOpener = useRef<HTMLButtonElement | null>(null)
  const mapOpener = useRef<HTMLButtonElement | null>(null)
  const openPhoto = useCallback((index: number) => setOpenIndex(index), [])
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
      <div className={styles.contactSheet}>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={`${styles.viewButton} ${styles.sheetButton}`}
            aria-haspopup="dialog"
            onClick={(event) => openMap(null, event.currentTarget)}
          >
            <span aria-hidden>⌖</span> Map view
          </button>
        </div>

        <ul className={styles.grid}>
          {photos.map((photo, index) => (
            <li key={photo.id} className={styles.frame}>
              <button
                type="button"
                className={styles.tile}
                aria-label={`${labels.openPhotoLabel || 'View photo'}: ${photo.alt || photo.caption || index + 1}`}
                onClick={(event) => {
                  gridOpener.current = event.currentTarget
                  openPhoto(index)
                }}
              >
                <SanityImage
                  src={photo.url}
                  alt=""
                  width={photo.width ?? 800}
                  height={photo.height ?? 800}
                  sizes="(min-width: 96rem) 12vw, (min-width: 64rem) 17vw, (min-width: 40rem) 25vw, (min-width: 23rem) 33vw, 50vw"
                  loading={index < 6 ? 'eager' : 'lazy'}
                  className={styles.tileImage}
                  style={{objectPosition: photoPosition(photo)}}
                />
              </button>
            </li>
          ))}
        </ul>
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
          className={`${styles.viewButton} ${styles.backToGrid}`}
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
