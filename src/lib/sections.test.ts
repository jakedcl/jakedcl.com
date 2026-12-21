import {describe, expect, it} from 'vitest'

import type {NavLabels, SiteChrome} from '@/lib/content'
import {sectionNavItems} from '@/lib/sections'

const chrome: SiteChrome = {
  overviewNavLabel: 'Overview',
  stackNavLabel: 'Stack',
  mainStackSidebarLabel: '',
  contactSidebarLabel: '',
  availabilityLine: '',
  menuOpenLabel: '',
  menuCloseLabel: '',
}

const nav: NavLabels = {work: 'Work', about: 'About'}

describe('sectionNavItems', () => {
  it('orders overview, work, photos, about and omits stack', () => {
    const items = sectionNavItems(chrome, nav, 'Gallery')
    expect(items.map((i) => i.slug)).toEqual(['overview', 'work', 'photos', 'about'])
    const photos = items.find((i) => i.slug === 'photos')
    expect(photos?.href).toBe('/photos')
    expect(photos?.label).toBe('Gallery')
    expect(items.some((i) => i.href === '/stack')).toBe(false)
  })

  it('falls back photos label to Photos when empty', () => {
    const items = sectionNavItems(chrome, nav, '')
    expect(items.find((i) => i.slug === 'photos')?.label).toBe('Photos')
  })
})