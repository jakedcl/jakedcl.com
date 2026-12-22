/**
 * Route structure (code, not content). Paths that are real pages or files, so a
 * Studio redirect can never take them over.
 */
export const SECTION_SLUGS = ['work', 'about'] as const

export type SectionSlug = (typeof SECTION_SLUGS)[number]

export const RESERVED_FIRST_SEGMENTS: ReadonlySet<string> = new Set([
  ...SECTION_SLUGS,
  'experience',
  'skills',
  'photos',
  'studio',
  'lab',
  'apple-icon',
  'opengraph-image',
  'manifest.webmanifest',
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
  'favicon-16.png',
  '_next',
])

export function isSectionSlug(value: string): value is SectionSlug {
  return (SECTION_SLUGS as readonly string[]).includes(value)
}

/**
 * The path the visitor sees. When Vercel regenerates the static homepage, `usePathname()` returns
 * `/index` on the server but `/` in the browser, and React throws a hydration error (#418).
 */
export function publicPathname(pathname: string): string {
  return pathname === '/index' ? '/' : pathname
}
