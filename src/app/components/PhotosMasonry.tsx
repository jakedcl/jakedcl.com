'use client'

import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react'

import type { Image } from '@/lib/content'
import { contentLinkBareClass } from '@/lib/contentLink'
import {
  portfolioMeta,
  portfolioSpaceNudge,
  portfolioTypeMeta,
  portfolioTypeMetaCaps,
} from '@/lib/portfolioUi'
import { photoPosition } from '@/lib/photo'
import type { GalleryLabels } from './ProjectGallery'
import SanityImage from './SanityImage'

const SWIPE_PX = 48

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

/**
 * Responsive column masonry of photos with a full-screen viewer (dialog: Esc, arrows, swipe).
 */
export default function PhotosMasonry({ photos, labels }: { photos: Image[]; labels: GalleryLabels }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const [open, setOpen] = useState<number | null>(null)

  if (photos.length === 0) return null

  const count = photos.length
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + count) % count))

  const openAt = (i: number) => {
    setOpen(i)
    dialogRef.current?.showModal()
  }
  const close = () => dialogRef.current?.close()

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (count < 2) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  const onTouchStart = (event: TouchEvent<HTMLDialogElement>) => {
    if (count < 2) return
    const t = event.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }

  const onTouchEnd = (event: TouchEvent<HTMLDialogElement>) => {
    if (!touchStart.current || count < 2) return
    const t = event.changedTouches[0]
    const dx = t.clientX - touchStart.current.x
    const dy = t.clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1)
    }
  }

  const current = open === null ? null : photos[open]
  const masonrySizes = '(min-width: 64rem) 10rem, (min-width: 42rem) 14rem, (min-width: 640px) 20rem, calc(100vw - 2.5rem)'

  return (
    <section {...(labels.ariaLabel ? { 'aria-label': labels.ariaLabel } : {})}>
      <ul className="columns-1 gap-3 sm:columns-2 lg:columns-3 min-[64rem]:columns-4 [&>li]:break-inside-avoid">
        {photos.map((photo, i) => (
          <li key={`${photo.url}-${i}`} className="mb-3">
            <OpenPhotoButton
              photo={photo}
              openLabel={labels.openPhotoLabel}
              onOpen={() => openAt(i)}
              sizes={masonrySizes}
              priority={i < 4}
            />
            {photo.caption ? (
              <p className={`${portfolioMeta} ${portfolioSpaceNudge}`}>{photo.caption}</p>
            ) : null}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="photo-lightbox m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0"
        onClose={() => setOpen(null)}
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        {...(current?.alt ? { 'aria-label': current.alt } : {})}
      >
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 sm:p-8"
          onClick={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          {current ? (
            <figure className="flex max-h-full min-h-0 flex-col items-center">
              <SanityImage
                key={current.url}
                src={current.url}
                alt={current.alt}
                width={current.width ?? 1600}
                height={current.height ?? 1200}
                sizes="100vw"
                loading="eager"
                className="h-auto max-h-[78dvh] w-auto max-w-full border border-cream/20 object-contain"
                style={{ aspectRatio: `${current.width ?? 4} / ${current.height ?? 3}` }}
              />
              {current.caption ? (
                <figcaption
                  className={`${portfolioTypeMeta} ${portfolioTypeMetaCaps} ${portfolioSpaceNudge} text-cream/70`}
                >
                  {current.caption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {count > 1 && labels.previousLabel ? (
              <button type="button" className={`gallery-control ${contentLinkBareClass}`} onClick={() => step(-1)}>
                {labels.previousLabel}
              </button>
            ) : null}
            {count > 1 && open !== null ? (
              <span className={`${portfolioTypeMeta} text-cream/70`}>
                {open + 1} / {count}
              </span>
            ) : null}
            {count > 1 && labels.nextLabel ? (
              <button type="button" className={`gallery-control ${contentLinkBareClass}`} onClick={() => step(1)}>
                {labels.nextLabel}
              </button>
            ) : null}
            {labels.closeLabel ? (
              <button type="button" className={`gallery-control ${contentLinkBareClass}`} onClick={close} autoFocus>
                {labels.closeLabel}
              </button>
            ) : null}
          </div>
        </div>
      </dialog>
    </section>
  )
}