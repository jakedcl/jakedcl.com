/**
 * Static whole-page 35mm-style photographic grain (tiled texture — no SVG filter on the DOM).
 */

export const FILM_GRAIN = {
  /** Seamless tile size in CSS pixels. */
  tileSize: 256,
  /** Layer opacity before blend mode (light touch on cream paper). */
  opacity: 0.052,
  mixBlendMode: 'multiply' as const,
} as const

/** High-frequency fractal noise tile; rendered once per repeat, not a live page filter. */
export function filmGrainTileDataUri(): string {
  const w = FILM_GRAIN.tileSize
  const h = FILM_GRAIN.tileSize
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <filter id="fg" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="4" seed="17" stitchTiles="stitch" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0" result="mono"/>
    <feComponentTransfer in="mono">
      <feFuncR type="identity"/>
      <feFuncG type="identity"/>
      <feFuncB type="identity"/>
      <feFuncA type="gamma" amplitude="1" exponent="1.35" offset="0"/>
    </feComponentTransfer>
  </filter>
  <rect width="100%" height="100%" filter="url(#fg)"/>
</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}