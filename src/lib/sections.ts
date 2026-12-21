import type {NavLabels, SiteChrome} from '@/lib/content'
import {SECTION_SLUGS, type SectionSlug} from '@/lib/routes'

/** Menu colors and order are fixed design (code); the labels come from Studio. */
const NAV_SECTION_ACCENTS: Record<SectionSlug, string> = {
  work: 'decoration-signal-yellow',
  stack: 'decoration-signal-red',
  about: 'decoration-signal-green',
}

const OVERVIEW_NAV_ACCENT = 'decoration-ink'
const PHOTOS_NAV_ACCENT = 'decoration-signal-yellow'

export type NavMenuSlug = 'overview' | SectionSlug | 'photos'

export type SectionNavItem = {
  slug: NavMenuSlug
  href: string
  label: string
  accentDecoration: string
}

/** Sidebar nav: Overview (home), Work, Stack, About; optional Photos when enabled in Studio. */
export function sectionNavItems(chrome: SiteChrome, nav: NavLabels, photosMenuLabel = ''): SectionNavItem[] {
  const items: SectionNavItem[] = []
  const overview = chrome.overviewNavLabel.trim()
  if (overview) {
    items.push({
      slug: 'overview',
      href: '/',
      label: overview,
      accentDecoration: OVERVIEW_NAV_ACCENT,
    })
  }
  for (const slug of SECTION_SLUGS) {
    const label = nav[slug]
    if (!label) continue
    items.push({
      slug,
      href: `/${slug}`,
      label,
      accentDecoration: NAV_SECTION_ACCENTS[slug],
    })
  }
  const photosLabel = photosMenuLabel.trim()
  if (photosLabel) {
    items.push({slug: 'photos', href: '/photos', label: photosLabel, accentDecoration: PHOTOS_NAV_ACCENT})
  }
  return items
}

/** Underside color for sidebar rotating nav bars (lab Work Menu pattern). */
export function navBarAccentCssVar(accentDecoration: string): string {
  switch (accentDecoration) {
    case 'decoration-signal-yellow':
      return 'var(--signal-yellow)'
    case 'decoration-signal-red':
      return 'var(--signal-red)'
    case 'decoration-signal-green':
      return 'var(--signal-green)'
    default:
      return 'var(--ink)'
  }
}

/** Slightly smaller hero type for long one-line section titles on narrow screens. */
export function introTitleCompact(title: string): boolean {
  const words = title.split(/\s+/).filter(Boolean)
  if (words.some((word) => word.length >= 14)) return true
  return title.length >= 18
}