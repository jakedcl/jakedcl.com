'use client'

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type TouchEvent,
} from 'react'

import type { Image } from '@/lib/content'
import { portfolioTypeMeta } from '@/lib/portfolioUi'
import SanityImage from './SanityImage'

const SWIPE_PX = 48

export type LightboxLabels = {
  previousLabel: string
  nextLabel: string
  closeLabel: string
}

function LightboxIcon({ kind }: { kind: 'prev' | 'next' | 'close' }) {
  if (kind === 'close') {
    return (
      <svg viewBox="0 0 24 24" width={20} height={20} fill="none" aria-hidden className="block">
        <path
          d="M6 6l12 12M18 6 6 18"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  const d = kind === 'prev' ? 'M14 6 8 12l6 6' : 'M10 6l6 6-6 6'
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" aria-hidden className="block">
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

type PhotoLightboxProps = {
  photos: Image[]
  index: number | null
  onClose: () => void
  onIndexChange: (index: number) => void
  labels: LightboxLabels
  galleryMode?: boolean
  footer?: ReactNode
}

/**
 * Shared full-screen photo viewer: blur backdrop, icon controls, keyboard and swipe.
 * Control names come from Studio (aria-label only; buttons show icons).
 */
export default function PhotoLightbox({
  photos,
  index,
  onClose,
  onIndexChange,
  labels,
  galleryMode,
  footer,
}: PhotoLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const count = photos.length
  const current = index !== null && index >= 0 && index < count ? photos[index] : null
  const width = current?.width ?? 1600
  const height = current?.height ?? 1200

  const step = useCallback(
    (by: number) => {
      if (index === null || count < 2) return
      onIndexChange((index + by + count) % count)
    },
    [count, index, onIndexChange],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (index !== null) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [index])

  useEffect(() => {
    if (index === null) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [index])

  useEffect(() => {
    if (index !== null) closeRef.current?.focus()
  }, [index])

  const onDialogClose = () => {
    onClose()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  const onTouchStart = (event: TouchEvent) => {
    if (count < 2) return
    const t = event.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }

  const onTouchEnd = (event: TouchEvent) => {
    if (!touchStart.current || count < 2) return
    const t = event.changedTouches[0]
    const dx = t.clientX - touchStart.current.x
    const dy = t.clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1)
    }
  }

  const onBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current
    if (!dialog) return
    const rect = dialog.getBoundingClientRect()
    const inDialog =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    if (!inDialog) onClose()
  }

  if (count === 0) return null

  const image = current && (
    <SanityImage
      key={current.url}
      src={current.url}
      alt={current.alt}
      width={width}
      height={height}
      sizes="100vw"
      quality={galleryMode ? 88 : undefined}
      loading="eager"
      className="photo-lightbox__image"
    />
  )

  return (
    <dialog
      ref={dialogRef}
      className={galleryMode ? 'photo-lightbox photo-lightbox--gallery' : 'photo-lightbox'}
      onClose={onDialogClose}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={onKeyDown}
      onClick={onBackdropClick}
      aria-label={current?.alt || (galleryMode ? 'Photo viewer' : undefined)}
    >
      <div
        className="photo-lightbox__stage"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={(event) => {
          event.stopPropagation()
          if (galleryMode && event.target instanceof Element && !event.target.closest('button, a, img, figcaption, .photo-lightbox__footer')) {
            onClose()
          }
        }}
      >
        <div className="photo-lightbox__top">
          {count > 1 && index !== null ? (
            <span className="photo-lightbox__counter">
              {index + 1} / {count}
            </span>
          ) : (
            <span />
          )}
          {galleryMode && footer ? <div className="photo-lightbox__footer">{footer}</div> : null}
          {labels.closeLabel ? (
            <button
              ref={closeRef}
              type="button"
              className="photo-lightbox__icon-btn"
              aria-label={labels.closeLabel}
              onClick={onClose}
            >
              <LightboxIcon kind="close" />
            </button>
          ) : null}
        </div>

        <div className="photo-lightbox__main">
          {count > 1 && labels.previousLabel ? (
            <button
              type="button"
              className="photo-lightbox__icon-btn photo-lightbox__icon-btn--edge"
              aria-label={labels.previousLabel}
              onClick={() => step(-1)}
            >
              <LightboxIcon kind="prev" />
            </button>
          ) : (
            <span className="photo-lightbox__nav-spacer" aria-hidden />
          )}

          {current ? (
            <figure className="photo-lightbox__figure">
              {galleryMode ? (
                <div
                  className="photo-lightbox__image-fit"
                  style={{'--photo-width': `${width}px`, '--photo-ratio': width / height} as CSSProperties}
                >
                  {image}
                </div>
              ) : image}
              {current.caption ? (
                <figcaption className={`photo-lightbox__caption ${portfolioTypeMeta}`}>
                  {current.caption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}

          {count > 1 && labels.nextLabel ? (
            <button
              type="button"
              className="photo-lightbox__icon-btn photo-lightbox__icon-btn--edge"
              aria-label={labels.nextLabel}
              onClick={() => step(1)}
            >
              <LightboxIcon kind="next" />
            </button>
          ) : (
            <span className="photo-lightbox__nav-spacer" aria-hidden />
          )}
        </div>
        {!galleryMode && footer ? <div className="photo-lightbox__footer">{footer}</div> : null}
      </div>
    </dialog>
  )
}
