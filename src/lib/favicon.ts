/** The Studio favicon as a 32×32 PNG from Sanity's image CDN. */
export function faviconUrl(assetUrl: string): string {
  const url = new URL(assetUrl)
  url.searchParams.set('w', '32')
  url.searchParams.set('h', '32')
  url.searchParams.set('fit', 'crop')
  url.searchParams.set('fm', 'png')
  return url.toString()
}

export const PUBLIC_FAVICON_16 = '/favicon/globe-16.png'
export const PUBLIC_FAVICON_32 = '/favicon/globe-32.png'
export const PUBLIC_FAVICON_512 = '/favicon/globe-512.png'

export function publicFavicon32(): string {
  return PUBLIC_FAVICON_32
}

/** A larger PNG of the Studio favicon, for the phone home-screen icon. */
export function faviconSourceUrl(assetUrl: string, edge = 512): string {
  const url = new URL(assetUrl)
  url.searchParams.set('w', String(edge))
  url.searchParams.set('h', String(edge))
  url.searchParams.set('fit', 'max')
  url.searchParams.set('fm', 'png')
  return url.toString()
}
