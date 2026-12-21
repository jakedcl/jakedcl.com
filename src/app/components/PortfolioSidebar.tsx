'use client'

import Image from 'next/image'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode} from 'react'

import HeaderGlobe from '@/app/components/HeaderGlobe'
import NewTabNote from '@/app/components/NewTabNote'
import type {Link as ContentLink, Site} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {type NavMenuSlug, navBarAccentCssVar, type SectionNavItem} from '@/lib/sections'

function MobileMenuIcon({kind}: {kind: 'open' | 'close'}) {
  if (kind === 'close') {
    return (
      <svg
        viewBox="0 0 24 24"
        width={22}
        height={22}
        fill="none"
        aria-hidden
        className="mobile-menu-btn__icon"
      >
        <path
          d="M6 6l12 12M18 6 6 18"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      aria-hidden
      className="mobile-menu-btn__icon"
    >
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function activeSlug(pathname: string): NavMenuSlug | undefined {
  if (pathname === '/') return 'overview'
  const segment = pathname.split('/').filter(Boolean)[0]
  if (segment === 'work') return 'work'
  if (segment === 'stack') return 'stack'
  if (segment === 'about') return 'about'
  if (segment === 'photos') return 'photos'
  return undefined
}

function SidebarPanel({
  site,
  navItems,
  active,
  onNavigate,
  navGlobeIndex,
  onNavGlobeIndex,
  footer,
  hideHomeBrand,
}: {
  site: Site
  navItems: SectionNavItem[]
  active: NavMenuSlug | undefined
  onNavigate?: () => void
  navGlobeIndex: number
  onNavGlobeIndex: (index: number | null) => void
  footer?: ReactNode
  /** Homepage: no globe or title in the sidebar (hero owns the brand). */
  hideHomeBrand?: boolean
}) {
  const contactLinks = site.footerLinks
  const navSectionCount = navItems.length

  return (
    <>
      {hideHomeBrand ? null : (
        <Link href="/" className="sidebar-brand" onClick={onNavigate}>
          <HeaderGlobe
            zap={false}
            zapDelaySeconds={0}
            navSpinIndex={navGlobeIndex}
            navSectionCount={navSectionCount}
          />
          <span className="sidebar-brand__title font-display">{site.bigTitle}</span>
        </Link>
      )}

      <nav
        className={`sidebar-bar-nav${hideHomeBrand ? ' sidebar-bar-nav--home-top' : ''}`}
        aria-label={site.navAriaLabel}
        onPointerLeave={() => onNavGlobeIndex(null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onNavGlobeIndex(null)
        }}
      >
        {navItems.map((item, index) => {
          const on = item.slug === active
          return (
            <Link
              key={item.slug}
              href={item.href}
              className={`sidebar-bar-nav__item${on ? ' sidebar-bar-nav__item--on' : ''}`}
              style={
                {'--bar-accent': navBarAccentCssVar(item.accentDecoration)} as CSSProperties
              }
              aria-current={on ? 'page' : undefined}
              onClick={onNavigate}
              onPointerEnter={() => onNavGlobeIndex(index)}
              onFocus={() => onNavGlobeIndex(index)}
            >
              <div className="sidebar-bar-nav__cube" aria-hidden>
                <div className="sidebar-bar-nav__face sidebar-bar-nav__face--front">
                  <b>{item.label}</b>
                </div>
                <div className="sidebar-bar-nav__face sidebar-bar-nav__face--under">
                  <b>{item.label}</b>
                </div>
              </div>
              <span className="sr-only">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {contactLinks.length > 0 ? (
        <div className="sidebar-block">
          {site.contactSidebarLabel ? (
            <h2 className="sidebar-block__label">{site.contactSidebarLabel}</h2>
          ) : null}
          <ul className="sidebar-contact">
            {contactLinks.map((link: ContentLink) => (
              <li key={link._key ?? link.href}>
                <a
                  href={link.href}
                  className={contentLinkClass}
                  {...(link.href.startsWith('http')
                    ? {target: '_blank', rel: 'noopener noreferrer'}
                    : {})}
                >
                  {link.label}
                  {link.href.startsWith('http') ? <NewTabNote note={site.newTabNote} /> : null}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="sidebar-by">
        <Image src="/by-dcldev.png" alt="" width={76} height={76} className="sidebar-by__img" />
      </div>

      {footer}
    </>
  )
}

export default function PortfolioSidebar({
  site,
  navItems,
}: {
  site: Site
  navItems: SectionNavItem[]
}) {
  const pathname = usePathname()
  const hideHomeBrand = pathname === '/'
  const active = activeSlug(pathname)
  const [open, setOpen] = useState(false)
  const [hoverNavIndex, setHoverNavIndex] = useState<number | null>(null)
  const dialogId = useId()

  const activeNavIndex = useMemo(
    () => navItems.findIndex((item) => item.slug === active),
    [navItems, active],
  )
  const navGlobeIndex =
    hoverNavIndex ?? (activeNavIndex >= 0 ? activeNavIndex : 0)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.classList.add('sidebar-menu-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('sidebar-menu-open')
    }
  }, [open])

  const closeMenu = () => setOpen(false)
  const panel = (
    <SidebarPanel
      site={site}
      navItems={navItems}
      active={active}
      onNavigate={closeMenu}
      navGlobeIndex={navGlobeIndex}
      onNavGlobeIndex={setHoverNavIndex}
      hideHomeBrand={hideHomeBrand}
    />
  )

  return (
    <>
      <header className={`mobile-topbar${hideHomeBrand ? ' mobile-topbar--home' : ''}`}>
        {hideHomeBrand ? null : (
          <Link href="/" className="mobile-topbar__brand">
            <HeaderGlobe zap={false} zapDelaySeconds={0} />
            <span className="font-display">{site.bigTitle}</span>
          </Link>
        )}
        {site.menuOpenLabel ? (
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={site.menuOpenLabel}
            aria-expanded={open}
            aria-controls={dialogId}
            onClick={() => setOpen(true)}
          >
            <MobileMenuIcon kind="open" />
          </button>
        ) : null}
      </header>

      <aside
        className={`portfolio-sidebar${hideHomeBrand ? ' portfolio-sidebar--home' : ''}`}
        aria-label={site.navAriaLabel}
      >
        <div className="portfolio-sidebar__inner">{panel}</div>
      </aside>

      {open ? (
        <div className="sidebar-overlay" role="presentation" onClick={() => setOpen(false)} />
      ) : null}

      <div
        id={dialogId}
        className={`sidebar-drawer${open ? ' sidebar-drawer--open' : ''}`}
        role="dialog"
        aria-modal={open}
        aria-hidden={!open}
        aria-label={site.navAriaLabel}
      >
        {site.menuCloseLabel ? (
          <div
            className={`sidebar-drawer__head${hideHomeBrand ? ' sidebar-drawer__head--home' : ''}`}
          >
            {hideHomeBrand ? null : (
              <Link href="/" className="mobile-topbar__brand" onClick={() => setOpen(false)}>
                <HeaderGlobe zap={false} zapDelaySeconds={0} />
                <span className="font-display">{site.bigTitle}</span>
              </Link>
            )}
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label={site.menuCloseLabel}
              onClick={() => setOpen(false)}
            >
              <MobileMenuIcon kind="close" />
            </button>
          </div>
        ) : null}
        <div className="sidebar-drawer__body">{panel}</div>
      </div>
    </>
  )
}