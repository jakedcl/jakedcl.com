'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import {
  contentLinkMarkClass,
  contentLinkRowClass,
} from '@/lib/contentLink'
import {
  portfolioTextPrimary,
  portfolioTypeNav,
} from '@/lib/portfolioUi'
import type { SectionSlug } from '@/lib/routes'
import type { SectionNavItem } from '@/lib/sections'

function WorkBackArrow() {
  return (
    <span className="section-nav-work-back-icon" aria-hidden>
      <svg viewBox="0 0 12 12" fill="none" className="block h-full w-full">
        <path
          d="M7.25 2.25 3.5 6l3.75 3.75"
          stroke="var(--signal-yellow)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

function isWorkItemPath(pathname: string | null): boolean {
  if (!pathname) return false
  const segments = pathname.split('/').filter(Boolean)
  return segments.length === 2 && segments[0] === 'work'
}

export default function SectionNav({
  items,
  active,
  ariaLabel,
}: {
  items: SectionNavItem[]
  active?: SectionSlug
  ariaLabel: string
}) {
  const pathname = usePathname()
  const workItemBack = isWorkItemPath(pathname)
  const trackRef = useRef<HTMLDivElement>(null)
  const slabRef = useRef<HTMLSpanElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map())
  const [ghostOn, setGhostOn] = useState(false)

  const activeItem = active ? items.find((i) => i.slug === active) : undefined

  const positionSlab = useCallback(() => {
    const slab = slabRef.current
    if (!slab || !active) return
    const el = itemRefs.current.get(active)
    const track = trackRef.current
    if (!el || !track) return
    const trackBox = track.getBoundingClientRect()
    const elBox = el.getBoundingClientRect()
    slab.style.left = `${elBox.left - trackBox.left}px`
    slab.style.width = `${elBox.width}px`
  }, [active])

  const positionGhost = useCallback((slug: string, on: boolean) => {
    const ghost = ghostRef.current
    if (!ghost) return
    if (!on || slug === active) {
      setGhostOn(false)
      return
    }
    const el = itemRefs.current.get(slug)
    const track = trackRef.current
    if (!el || !track) return
    const trackBox = track.getBoundingClientRect()
    const elBox = el.getBoundingClientRect()
    ghost.style.left = `${elBox.left - trackBox.left}px`
    ghost.style.width = `${elBox.width}px`
    setGhostOn(true)
  }, [active])

  useLayoutEffect(() => {
    positionSlab()
    const slab = slabRef.current
    if (slab) {
      slab.classList.add('section-nav-slab--instant')
      void slab.offsetWidth
      requestAnimationFrame(() => slab.classList.remove('section-nav-slab--instant'))
    }

    const onResize = () => positionSlab()
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [active, items, pathname, positionSlab])

  if (items.length === 0) return null

  const setItemRef = (slug: string) => (node: HTMLElement | null) => {
    if (node) itemRefs.current.set(slug, node)
    else itemRefs.current.delete(slug)
  }

  return (
    <nav {...(ariaLabel ? { 'aria-label': ariaLabel } : {})} className="section-nav">
      <div ref={trackRef} className="section-nav-track relative flex flex-wrap gap-1">
        {active && activeItem ? (
          <span
            ref={slabRef}
            aria-hidden
            className="section-nav-slab"
            style={{ backgroundColor: activeItem.slabBg }}
          />
        ) : null}
        <span
          ref={ghostRef}
          aria-hidden
          className={`section-nav-ghost ${ghostOn ? 'section-nav-ghost--on' : ''}`}
        />

        {items.map((item) => {
          const isCurrent = active === item.slug
          const litClass = isCurrent && item.litOnSlab ? 'section-nav-link--lit' : ''
          const className = `section-nav-link ${portfolioTypeNav} ${portfolioTextPrimary} ${litClass}`.trim()

          const pointerHandlers = {
            onPointerEnter: () => positionGhost(item.slug, true),
            onPointerLeave: () => positionGhost(item.slug, false),
            onFocus: (event: React.FocusEvent<HTMLElement>) => {
              if (event.target.matches(':focus-visible')) positionGhost(item.slug, true)
            },
            onBlur: () => positionGhost(item.slug, false),
          }

          if (isCurrent && workItemBack && item.slug === 'work') {
            return (
              <Link
                key={item.slug}
                ref={setItemRef(item.slug)}
                href="/work"
                aria-current="page"
                className={`${className} section-nav-link--work-back ${contentLinkRowClass}`}
                {...pointerHandlers}
              >
                <WorkBackArrow />
                <span
                  className={`${contentLinkMarkClass} underline decoration-ink/30 underline-offset-[3px]`}
                >
                  {item.label}
                </span>
              </Link>
            )
          }

          if (isCurrent) {
            return (
              <span
                key={item.slug}
                ref={setItemRef(item.slug)}
                aria-current="page"
                className={className}
              >
                {item.label}
              </span>
            )
          }

          return (
            <Link
              key={item.slug}
              ref={setItemRef(item.slug)}
              href={`/${item.slug}`}
              className={className}
              {...pointerHandlers}
            >
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}