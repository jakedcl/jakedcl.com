'use client'

import { useState } from 'react'

import type { Image } from '@/lib/content'
import { portfolioMeta, portfolioSpaceNudge } from '@/lib/portfolioUi'
import { photoPosition } from '@/lib/photo'
import type { GalleryLabels } from './ProjectGallery'
import PhotoLightbox from './PhotoLightbox'
import SanityImage from './SanityImage'

function OpenPhotoButton({
  photo,
  openLabel,
  onOpen,
  sizes,
  priority,
}: {
  photo: Image
  openLabel: string
  onOpen: () => void
  sizes: string
  priority?: boolean
}) {
  const name = [openLabel, photo.alt].filter(Boolean).join(': ')
  const width = photo.width ?? 1200
  const height = photo.height ?? 1600

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group block w-full cursor-zoom-in overflow-hidden border border-ink/12 bg-cream text-left"
      {...(name ? { 'aria-label': name } : {})}
    >
      <SanityImage
        src={photo.url}
        alt={openLabel ? '' : photo.alt}
        width={width}
        height={height}
        sizes={sizes}
        {...(priority ? { priority: true } : { loading: 'lazy' })}
        className="h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
        style={{ objectPosition: photoPosition(photo) }}
      />
    </button>
  )
}

/** Responsive column masonry of photos with the shared full-screen lightbox. */
export default function PhotosMasonry({ photos, labels }: { photos: Image[]; labels: GalleryLabels }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (photos.length === 0) return null

  const masonrySizes = '(min-width: 64rem) 10rem, (min-width: 42rem) 14rem, (min-width: 640px) 20rem, calc(100vw - 2.5rem)'

  return (
    <section {...(labels.ariaLabel ? { 'aria-label': labels.ariaLabel } : {})}>
      <ul className="columns-1 gap-3 sm:columns-2 lg:columns-3 min-[64rem]:columns-4 [&>li]:break-inside-avoid">
        {photos.map((photo, i) => (
          <li key={`${photo.url}-${i}`} className="mb-3">
            <OpenPhotoButton
              photo={photo}
              openLabel={labels.openPhotoLabel}
              onOpen={() => setOpenIndex(i)}
              sizes={masonrySizes}
              priority={i < 4}
            />
            {photo.caption ? (
              <p className={`${portfolioMeta} ${portfolioSpaceNudge}`}>{photo.caption}</p>
            ) : null}
          </li>
        ))}
      </ul>

      <PhotoLightbox
        photos={photos}
        index={openIndex}
        onClose={() => setOpenIndex(null)}
        onIndexChange={setOpenIndex}
        labels={{
          previousLabel: labels.previousLabel,
          nextLabel: labels.nextLabel,
          closeLabel: labels.closeLabel,
        }}
      />
    </section>
  )
}