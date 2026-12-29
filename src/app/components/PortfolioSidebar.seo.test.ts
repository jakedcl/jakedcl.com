import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {describe, expect, it, vi} from 'vitest'

import type {Site} from '@/lib/content'
import type {SectionNavItem} from '@/lib/sections'

import {MobileMenuProvider} from './MobileMenu'
import PortfolioSidebar from './PortfolioSidebar'

const nav = vi.hoisted(() => ({pathname: '/work'}))
vi.mock('next/navigation', () => ({usePathname: () => nav.pathname}))

const site = {
  bigTitle: 'JAKE DCL',
  navAriaLabel: 'Sections',
  menuOpenLabel: 'Menu',
  menuCloseLabel: 'Close',
  footerLinks: [],
} as unknown as Site

const navItems: SectionNavItem[] = [
  {
    slug: 'overview',
    label: 'Overview',
    href: '/',
    accentDecoration: 'signal-yellow',
  },
  {
    slug: 'work',
    label: 'Work',
    href: '/work',
    accentDecoration: 'signal-blue',
  },
]

/** Rough HTML-to-visible-string (text nodes only; skips attribute values). */
function visibleTextFromHtml(html: string): string {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
  const parts: string[] = []
  const re = />([^<]+)</g
  let match: RegExpExecArray | null
  while ((match = re.exec(body))) {
    const chunk = match[1].replace(/\s+/g, ' ').trim()
    if (chunk) parts.push(chunk)
  }
  return parts.join(' · ')
}

describe('PortfolioSidebar SEO markup', () => {
  it('does not repeat flip-cube menu labels as text nodes', () => {
    nav.pathname = '/work'
    const html = renderToString(
      createElement(MobileMenuProvider, null, createElement(PortfolioSidebar, {site, navItems})),
    )
    const text = visibleTextFromHtml(html)
    expect(text.match(/Overview/g)?.length ?? 0).toBe(0)
    expect(text.match(/Work/g)?.length ?? 0).toBe(0)
    expect(html).toContain('data-nosnippet')
    expect(html).toContain('aria-label="Overview"')
    expect(html).toContain('data-nav-label="Overview"')
  })

  it('does not ship a second closed-drawer copy of the menu panel', () => {
    nav.pathname = '/work'
    const html = renderToString(
      createElement(MobileMenuProvider, null, createElement(PortfolioSidebar, {site, navItems})),
    )
    expect(html.match(/class="sidebar-bar-nav"/g)?.length).toBe(1)
    expect(html.match(/sidebar-brand__title/g)?.length).toBe(1)
    expect(html).not.toMatch(/sidebar-drawer__body[\s\S]*sidebar-bar-nav/)
    expect(visibleTextFromHtml(html).match(/JAKE DCL/g)?.length ?? 0).toBe(2)
  })
})