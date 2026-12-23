/**
 * Static whole-page 35mm-style photographic grain (tiled texture — no SVG filter on the DOM).
 */

export const FILM_GRAIN = {
  /** Seamless tile size in CSS pixels. */
  tileSize: 256,
  /** Light touch on cream paper. */
  opacity: 0.052,
} as const

/**
 * High-frequency fractal noise tile; rendered once per repeat, not a live page filter.
 * Black with the darkness in its alpha: plain blending then looks the same as multiplying gray grain.
 * mix-blend-mode would tie this full-page layer to everything that moves under it.
 */
export function filmGrainTileDataUri(): string {
  const w = FILM_GRAIN.tileSize
  const h = FILM_GRAIN.tileSize
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <filter id="fg" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="4" seed="17" stitchTiles="stitch" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0" result="mono"/>
    <feColorMatrix in="mono" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1" result="dark"/>
    <feComponentTransfer in="mono" result="coverage">
      <feFuncR type="identity"/>
      <feFuncG type="identity"/>
      <feFuncB type="identity"/>
      <feFuncA type="gamma" amplitude="1" exponent="1.35" offset="0"/>
    </feComponentTransfer>
    <feComposite in="dark" in2="coverage" operator="in"/>
  </filter>
  <rect width="100%" height="100%" filter="url(#fg)"/>
</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}