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

function OpenButton({
  photo,
  openLabel,
  onOpen,
  className,
  children,
}: {
  photo: Image
  openLabel: string
  onOpen: () => void
  className: string
  children: React.ReactNode
}) {
  const name = [openLabel, photo.alt].filter(Boolean).join(': ')
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group block w-full cursor-zoom-in overflow-hidden border border-ink/12 bg-cream text-left ${className}`}
      {...(name ? { 'aria-label': name } : {})}
    >
      {children}
    </button>
  )
}

/**
 * All of a project's screenshots: the first one large, the rest in a grid.
 * Clicking one opens the shared full-screen lightbox.
 */
export default function ProjectGallery({ photos, labels }: { photos: Image[]; labels: GalleryLabels }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (photos.length === 0) return null

  const [lead, ...rest] = photos

  return (
    <section {...(labels.ariaLabel ? { 'aria-label': labels.ariaLabel } : {})}>
      <figure>
        <OpenButton photo={lead} openLabel={labels.openPhotoLabel} onOpen={() => setOpenIndex(0)} className="">
          <SanityImage
            src={lead.url}
            alt={labels.openPhotoLabel ? '' : lead.alt}
            width={lead.width ?? 1600}
            height={lead.height ?? 1200}
            sizes="(min-width: 42rem) 40rem, 100vw"
            priority
            className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
            style={{ objectPosition: photoPosition(lead) }}
          />
        </OpenButton>
        {lead.caption ? (
          <figcaption className={`${portfolioMeta} ${portfolioSpaceNudge}`}>
            {lead.caption}
          </figcaption>
        ) : null}
      </figure>

      {rest.length > 0 ? (
        <ul className={`${portfolioSpaceNudge} grid grid-cols-2 gap-3 sm:grid-cols-3`}>
          {rest.map((photo, i) => (
            <li key={`${photo.url}-${i}`}>
              <OpenButton
                photo={photo}
                openLabel={labels.openPhotoLabel}
                onOpen={() => setOpenIndex(i + 1)}
                className=""
              >
                <SanityImage
                  src={photo.url}
                  alt={labels.openPhotoLabel ? '' : photo.alt}
                  width={photo.width ?? 1200}
                  height={photo.height ?? 900}
                  sizes="(min-width: 42rem) 13rem, 50vw"
                  className="aspect-[4/3] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  style={{ objectPosition: photoPosition(photo) }}
                />
              </OpenButton>
            </li>
          ))}
        </ul>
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