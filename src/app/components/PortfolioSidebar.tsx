'use client'

import Image from 'next/image'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useEffect, useMemo, useState, type CSSProperties, type ReactNode} from 'react'

import HeaderGlobe from '@/app/components/HeaderGlobe'
import {
  GlobeCloseButton,
  HamburgerMenuButton,
  useMobileMenu,
} from '@/app/components/MobileMenu'
import NewTabNote from '@/app/components/NewTabNote'
import type {Link as ContentLink, Site} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {type NavMenuSlug, navBarAccentCssVar, type SectionNavItem} from '@/lib/sections'
import {publicPathname} from '@/lib/routes'

function activeSlug(pathname: string): NavMenuSlug | undefined {
  if (pathname === '/') return 'overview'
  const segment = pathname.split('/').filter(Boolean)[0]
  if (segment === 'work') return 'work'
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
}: {
  site: Site
  navItems: SectionNavItem[]
  active: NavMenuSlug | undefined
  onNavigate?: () => void
  navGlobeIndex: number
  onNavGlobeIndex: (index: number | null) => void
  footer?: ReactNode
}) {
  const contactLinks = site.footerLinks
  const navSectionCount = navItems.length

  return (
    <>
      <Link href="/" className="sidebar-brand" onClick={onNavigate} data-nosnippet>
        <HeaderGlobe
          zap={false}
          zapDelaySeconds={0}
          navSpinIndex={navGlobeIndex}
          navSectionCount={navSectionCount}
        />
        <span className="sidebar-brand__title font-display">{site.bigTitle}</span>
      </Link>

      <nav
        className="sidebar-bar-nav"
        aria-label={site.navAriaLabel}
        data-nosnippet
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
              aria-label={item.label}
              aria-current={on ? 'page' : undefined}
              onClick={onNavigate}
              onPointerEnter={() => onNavGlobeIndex(index)}
              onFocus={() => onNavGlobeIndex(index)}
            >
              <div className="sidebar-bar-nav__cube" aria-hidden>
                <div className="sidebar-bar-nav__face sidebar-bar-nav__face--front">
                  <b data-nav-label={item.label} />
                </div>
                <div className="sidebar-bar-nav__face sidebar-bar-nav__face--under">
                  <b data-nav-label={item.label} />
                </div>
              </div>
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
  const pathname = publicPathname(usePathname())
  /** Homepage: no mobile top bar — the hero globe is the menu button. */
  const isHomepage = pathname === '/'
  const active = activeSlug(pathname)
  const {open, setOpen, dialogId} = useMobileMenu()
  const [hoverNavIndex, setHoverNavIndex] = useState<number | null>(null)
  const [menuSpinBurst, setMenuSpinBurst] = useState(0)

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
      // The closed drawer is inert and drops focus, so hand it back to the button that opened it.
      document
        .querySelector<HTMLElement>(`button[aria-controls="${dialogId}"]`)
        ?.focus({preventScroll: true})
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('sidebar-menu-open')
    }
  }, [open, setOpen, dialogId])

  const closeMenu = () => setOpen(false)
  const panel = (
    <SidebarPanel
      site={site}
      navItems={navItems}
      active={active}
      onNavigate={closeMenu}
      navGlobeIndex={navGlobeIndex}
      onNavGlobeIndex={setHoverNavIndex}
    />
  )

  return (
    <>
      {/* Homepage: no bar, the hero title carries the menu button. */}
      {isHomepage ? null : (
        <header className="mobile-topbar" data-nosnippet>
          <Link href="/" className="mobile-topbar__brand" data-nosnippet>
            <span className="font-display">{site.bigTitle}</span>
            <HeaderGlobe zap={false} zapDelaySeconds={0} spinBurst={menuSpinBurst} />
          </Link>
          {site.menuOpenLabel ? (
            <HamburgerMenuButton
              openLabel={site.menuOpenLabel}
              closeLabel={site.menuCloseLabel || site.menuOpenLabel}
              onOpen={() => setMenuSpinBurst((count) => count + 1)}
            />
          ) : null}
        </header>
      )}

      <aside className="portfolio-sidebar" aria-label={site.navAriaLabel} data-nosnippet>
        <div className="portfolio-sidebar__inner">{panel}</div>
      </aside>

      {open ? (
        <div className="sidebar-overlay" role="presentation" onClick={() => setOpen(false)} />
      ) : null}

      <div
        id={dialogId}
        className="sidebar-menu"
        role="dialog"
        aria-modal={open}
        inert={!open}
        aria-label={site.navAriaLabel}
        data-nosnippet
      >
        {open && isHomepage && site.menuCloseLabel ? (
          <GlobeCloseButton label={site.menuCloseLabel} />
        ) : null}
        <div className={`sidebar-drawer${open ? ' sidebar-drawer--open' : ''}`}>
          <div className="sidebar-drawer__body">{open ? panel : null}</div>
        </div>
      </div>
    </>
  )
}
