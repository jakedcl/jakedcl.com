import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {expect, it, vi} from 'vitest'

import type {Site} from '@/lib/content'

import {MobileMenuProvider} from './MobileMenu'
import PortfolioSidebar from './PortfolioSidebar'

const nav = vi.hoisted(() => ({pathname: '/'}))
vi.mock('next/navigation', () => ({usePathname: () => nav.pathname}))

const site = {
  bigTitle: 'Site',
  navAriaLabel: 'Sections',
  menuOpenLabel: 'Menu',
  menuCloseLabel: 'Close',
  footerLinks: [],
} as unknown as Site

function render(pathname: string) {
  nav.pathname = pathname
  return renderToString(
    createElement(MobileMenuProvider, null, createElement(PortfolioSidebar, {site, navItems: []})),
  )
}

// Vercel regenerates the static homepage as /index; other markup than / breaks hydration (#418).
it('renders the same homepage markup for / and /index', () => {
  expect(render('/index')).toBe(render('/'))
  expect(render('/work')).not.toBe(render('/'))
})
