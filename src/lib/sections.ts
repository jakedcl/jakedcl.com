import type {NavLabels, SiteChrome} from '@/lib/content'

/** Menu colors and order are fixed design (code); the labels come from Studio. */
const NAV_SECTION_ACCENTS = {
  work: 'decoration-signal-yellow',
  photos: 'decoration-signal-red',
  about: 'decoration-signal-green',
} as const

const OVERVIEW_NAV_ACCENT = 'decoration-ink'

export type NavMenuSlug = 'overview' | 'work' | 'photos' | 'about'

export type SectionNavItem = {
  slug: NavMenuSlug
  href: string
  label: string
  accentDecoration: string
}

const PHOTOS_NAV_FALLBACK = 'Photos'

/** Sidebar nav: Overview, Work, Photos, About (Stack lives on About). */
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
  if (nav.work) {
    items.push({
      slug: 'work',
      href: '/work',
      label: nav.work,
      accentDecoration: NAV_SECTION_ACCENTS.work,
    })
  }
  items.push({
    slug: 'photos',
    href: '/photos',
    label: photosMenuLabel.trim() || PHOTOS_NAV_FALLBACK,
    accentDecoration: NAV_SECTION_ACCENTS.photos,
  })
  if (nav.about) {
    items.push({
      slug: 'about',
      href: '/about',
      label: nav.about,
      accentDecoration: NAV_SECTION_ACCENTS.about,
    })
  }
  return items
}

/** Underside color for sidebar rotating nav bars (lab Work Menu pattern). */
export function navBarAccentCssVar(accentDecoration: string): string {
  switch (accentDecoration) {
    case 'decoration-signal-yellow':
      return 'var(--signal-yellow)'
    case 'decoration-signal-blue':
      return 'var(--signal-blue)'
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