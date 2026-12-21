import { describe, expect, it } from 'vitest'

import {
  metadataBaseUrl,
  safeHttpUrl,
  sanityCdnImageSrc,
  sanitizeHref,
  serializeJsonLd,
} from './safeWeb'

describe('sanitizeHref', () => {
  it('allows http, https, mailto, tel', () => {
    expect(sanitizeHref('https://example.com')).toBe('https://example.com')
    expect(sanitizeHref('mailto:jake@example.com')).toBe('mailto:jake@example.com')
    expect(sanitizeHref('tel:+15551234567')).toBe('tel:+15551234567')
  })

  it('allows relative paths and fragments', () => {
    expect(sanitizeHref('/work/foo')).toBe('/work/foo')
    expect(sanitizeHref('#section')).toBe('#section')
  })

  it('rejects javascript and protocol-relative URLs', () => {
    expect(sanitizeHref('javascript:alert(1)')).toBe('')
    expect(sanitizeHref('  JavaScript:alert(1)')).toBe('')
    expect(sanitizeHref('//evil.example')).toBe('')
    expect(sanitizeHref('data:text/html,hi')).toBe('')
  })
})

describe('serializeJsonLd', () => {
  it('escapes < in JSON output', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('</script>')
    expect(out).toContain('\\u003c/script>')
  })
})

describe('safeHttpUrl', () => {
  it('returns empty for missing or invalid input', () => {
    expect(safeHttpUrl(undefined)).toBe('')
    expect(safeHttpUrl('not a url')).toBe('')
    expect(safeHttpUrl('javascript:alert(1)')).toBe('')
  })
})

describe('sanityCdnImageSrc', () => {
  it('returns non-CDN and empty src unchanged', () => {
    expect(sanityCdnImageSrc('/opengraph-image', 100, 75)).toBe('/opengraph-image')
    expect(sanityCdnImageSrc('', 100, 75)).toBe('')
  })

  it('adds resize params for valid Sanity CDN URLs', () => {
    const src = 'https://cdn.sanity.io/images/proj/prod/abc123.png'
    const out = sanityCdnImageSrc(src, 640, 80)
    expect(out).toContain('w=640')
    expect(out).toContain('q=80')
  })

  it('supports square crop params', () => {
    const src = 'https://cdn.sanity.io/images/proj/prod/abc123.png'
    const out = sanityCdnImageSrc(src, 160, 75, {height: 160, fit: 'crop'})
    expect(out).toContain('w=160')
    expect(out).toContain('h=160')
    expect(out).toContain('fit=crop')
  })
})

describe('metadataBaseUrl', () => {
  it('returns undefined for invalid site URLs', () => {
    expect(metadataBaseUrl('')).toBeUndefined()
    expect(metadataBaseUrl('ftp://example.com')).toBeUndefined()
  })

  it('parses a normal https site URL', () => {
    expect(metadataBaseUrl('https://jakedcl.com/')?.href).toBe('https://jakedcl.com/')
  })
})