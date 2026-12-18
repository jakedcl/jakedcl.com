'use client'

import { useState } from 'react'

import type { Image } from '@/lib/content'
import {
  portfolioMeta,
  portfolioSpaceNudge,
} from '@/lib/portfolioUi'
import { photoPosition } from '@/lib/photo'
import PhotoLightbox, { type LightboxLabels } from './PhotoLightbox'
import SanityImage from './SanityImage'

export type GalleryLabels = LightboxLabels & {
  ariaLabel: string
  openPhotoLabel: string
}

function MainPhotoButton({
  photo,
  openLabel,
  onOpen,
  children,
}: {
  photo: Image
  openLabel: string
  onOpen: () => void
  children: React.ReactNode
}) {
  const name = [openLabel, photo.alt].filter(Boolean).join(': ')
  return (
    <button
      type="button"
      onClick={onOpen}
      className="work-project-gallery__main-btn group block w-full cursor-zoom-in overflow-hidden border border-ink/12 bg-cream text-left"
      {...(name ? { 'aria-label': name } : {})}
    >
      {children}
    </button>
  )
}

/**
 * Project hero gallery: one large photo with a thumbnail strip when there is more than one.
 * Clicking the large photo opens the shared full-screen lightbox.
 */
export default function ProjectGallery({
  photos,
  labels,
  actions,
}: {
  photos: Image[]
  labels: GalleryLabels
  actions?: React.ReactNode
}) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (photos.length === 0) return null

  const selected = photos[selectedIndex] ?? photos[0]

  return (
    <section
      className="work-project-gallery"
      {...(labels.ariaLabel ? { 'aria-label': labels.ariaLabel } : {})}
    >
      <figure className="work-project-gallery__main">
        <MainPhotoButton
          photo={selected}
          openLabel={labels.openPhotoLabel}
          onOpen={() => setOpenIndex(selectedIndex)}
        >
          <SanityImage
            key={selected.url}
            src={selected.url}
            alt={labels.openPhotoLabel ? '' : selected.alt}
            width={selected.width ?? 1400}
            height={selected.height ?? 900}
            sizes="(min-width: 900px) 900px, 100vw"
            priority
            className="work-project-page__hero-img aspect-[16/10] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
            style={{ objectPosition: photoPosition(selected) }}
          />
        </MainPhotoButton>
        {selected.caption ? (
          <figcaption className={`${portfolioMeta} ${portfolioSpaceNudge}`}>
            {selected.caption}
          </figcaption>
        ) : null}
      </figure>

      {photos.length > 1 ? (
        <div
          className={`work-project-gallery__meta${actions ? '' : ' work-project-gallery__meta--thumbs-only'}`}
        >
          <ul className="work-project-gallery__thumbs" role="list">
            {photos.map((photo, i) => {
              const isSelected = i === selectedIndex
              return (
                <li key={`${photo.url}-${i}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(i)}
                    className={`work-project-gallery__thumb${isSelected ? ' work-project-gallery__thumb--selected' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    <SanityImage
                      src={photo.url}
                      alt={photo.alt}
                      width={photo.width ?? 400}
                      height={photo.height ?? 300}
                      sizes="4.5rem"
                      className="work-project-gallery__thumb-img"
                      style={{ objectPosition: photoPosition(photo) }}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
          {actions ? <div className="work-project-gallery__actions">{actions}</div> : null}
        </div>
      ) : actions ? (
        <div className="work-project-gallery__meta work-project-gallery__meta--actions-only">
          <div className="work-project-gallery__actions">{actions}</div>
        </div>
      ) : null}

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