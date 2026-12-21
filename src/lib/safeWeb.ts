const ALLOWED_ABSOLUTE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

function trim(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

function stripDangerousScheme(value: string): string {
  const compact = value.replace(/\s+/g, '').toLowerCase()
  if (
    compact.startsWith('javascript:') ||
    compact.startsWith('data:') ||
    compact.startsWith('vbscript:')
  ) {
    return ''
  }
  return value
}

/** Absolute http(s) URLs only; invalid or non-http(s) input becomes empty. */
export function safeHttpUrl(value: string | null | undefined): string {
  const normalized = trim(value)
  if (!normalized) return ''
  try {
    const url = new URL(normalized)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : ''
  } catch {
    return ''
  }
}

/** Same acceptance rules as safeHttpUrl, but returns the typed string when valid. */
export function safeHttpUrlAsTyped(value: string | null | undefined): string {
  return safeHttpUrl(value) ? trim(value) : ''
}

/**
 * href values from Studio: http(s), mailto, tel, or safe relative paths.
 * Rejects javascript:, data:, and protocol-relative // URLs.
 */
export function sanitizeHref(value: string | null | undefined): string {
  const normalized = trim(value)
  if (!normalized) return ''
  const safe = stripDangerousScheme(normalized)
  if (!safe) return ''
  if (safe.startsWith('//')) return ''
  if (safe.startsWith('/') || safe.startsWith('#')) return safe
  if (/^[a-z][a-z0-9+.-]*:/i.test(safe)) {
    try {
      const url = new URL(safe)
      return ALLOWED_ABSOLUTE_PROTOCOLS.has(url.protocol) ? safe : ''
    } catch {
      return ''
    }
  }
  if (/^[./]/.test(safe) && !safe.includes(':')) return safe
  return ''
}

/** For Next metadataBase and other absolute-site URLs. */
export function safeAbsoluteHttpUrl(value: string | null | undefined): string {
  return safeHttpUrl(value).replace(/\/+$/, '')
}

/** Parsed metadataBase when the site URL is a valid absolute http(s) address. */
export function metadataBaseUrl(value: string | null | undefined): URL | undefined {
  const base = safeAbsoluteHttpUrl(value)
  if (!base) return undefined
  try {
    return new URL(base)
  } catch {
    return undefined
  }
}

export type SanityCdnImageOptions = {
  height?: number
  fit?: 'max' | 'min' | 'crop' | 'clip' | 'fill' | 'scale'
}

/**
 * Resize params for Sanity CDN image URLs. Returns the original src when parsing fails.
 */
export function sanityCdnImageSrc(
  src: string,
  width: number,
  quality: number | undefined,
  options?: SanityCdnImageOptions,
): string {
  if (typeof src !== 'string' || !src) return src
  if (!src.startsWith('https://cdn.sanity.io/')) return src
  try {
    const url = new URL(src)
    url.searchParams.set('w', String(width))
    if (options?.height != null) url.searchParams.set('h', String(options.height))
    url.searchParams.set('q', String(quality ?? url.searchParams.get('q') ?? 75))
    url.searchParams.set('fit', options?.fit ?? url.searchParams.get('fit') ?? 'max')
    if (!url.searchParams.has('auto')) url.searchParams.set('auto', 'format')
    return url.toString()
  } catch {
    return src
  }
}

/** JSON-LD in a script tag: escape < so values cannot break out of the script. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}