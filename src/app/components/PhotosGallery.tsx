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
  const viewButton = useRef<HTMLButtonElement>(null)
  const openPhoto = useCallback((index: number) => setOpenIndex(index), [])
  const hasLocations = photos.some((photo) => photo.location)
  const location = openIndex === null ? undefined : photos[openIndex]?.location

  if (photos.length === 0) return null

  function openLocation(point: PhotoLocation) {
    setOpenIndex(null)
    setMapFocus(point)
    setShowMap(true)
    requestAnimationFrame(() => viewButton.current?.focus())
  }

  return (
    <section aria-label={labels.ariaLabel || undefined}>
      <div className={styles.toolbar}>
        <button
          type="button"
          ref={viewButton}
          className={styles.viewButton}
          aria-controls="photos-view"
          onClick={() => {
            setMapFocus(null)
            setShowMap(!showMap)
          }}
        >
          <span aria-hidden>{showMap ? '▦' : '⌖'}</span> {showMap ? 'Back to grid' : 'Map view'}
        </button>
      </div>

      <div id="photos-view">
        {showMap ? (
          hasLocations ? (
            <PhotoMap photos={photos} focus={mapFocus} onOpen={openPhoto} />
          ) : (
            <p className={styles.mapPlaceholder} role="status">No photos with a location yet.</p>
          )
        ) : (
          <ul className={styles.grid}>
            {photos.map((photo, index) => (
              <li key={photo.id}>
                <button
                  type="button"
                  className={styles.tile}
                  aria-label={`${labels.openPhotoLabel || 'View photo'}: ${photo.alt || photo.caption || index + 1}`}
                  onClick={() => openPhoto(index)}
                >
                  <SanityImage
                    src={photo.url}
                    alt=""
                    width={photo.width ?? 800}
                    height={photo.height ?? 800}
                    sizes="(min-width: 1280px) 16vw, (min-width: 768px) 25vw, 50vw"
                    loading={index < 4 ? 'eager' : 'lazy'}
                    className={styles.tileImage}
                    style={{objectPosition: photoPosition(photo)}}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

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
        footer={location && <PhotoMiniMap location={location} onOpen={() => openLocation(location)} />}
      />
    </section>
  )
}
