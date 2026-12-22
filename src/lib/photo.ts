import type {Image} from '@/lib/content'
import {sanityCdnImageSrc} from '@/lib/safeWeb'

/** Studio hotspot as a CSS object-position, so cropped thumbnails keep the chosen focus. */
export function photoPosition(image: Image): string | undefined {
  if (!image.hotspot) return undefined
  const pct = (value: number) => `${Math.round(Math.min(1, Math.max(0, value)) * 1000) / 10}%`
  return `${pct(image.hotspot.x)} ${pct(image.hotspot.y)}`
}

/** Cover 1x to 3x screens at thumbnail size without a long srcset per photo. */
const TILE_WIDTHS = [200, 320, 400]
const TILE_QUALITY = 50

/** Thumbnail addresses, shared by the grid and the map so a photo loaded in one is ready in the other. */
export function photoTileImage(photo: Image): {srcSet: string; src: string} {
  return {
    srcSet: TILE_WIDTHS.map((width) => `${sanityCdnImageSrc(photo.url, width, TILE_QUALITY)} ${width}w`).join(', '),
    src: sanityCdnImageSrc(photo.url, TILE_WIDTHS[1], TILE_QUALITY),
  }
}
