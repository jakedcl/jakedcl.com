import { describe, expect, it } from 'vitest'

import { FILM_GRAIN, filmGrainTileDataUri } from './filmGrain'

describe('filmGrain', () => {
  it('uses a static turbulence tile, not grid quantize filters', () => {
    const uri = filmGrainTileDataUri()
    expect(uri).toMatch(/^data:image\/svg\+xml,/)
    const decoded = decodeURIComponent(uri.replace(/^data:image\/svg\+xml,/, ''))
    expect(decoded).toContain('feTurbulence')
    expect(decoded).not.toContain('feMorphology')
    expect(decoded).not.toContain('feTile')
    expect(decoded).toContain('stitchTiles="stitch"')
  })

  it('keeps tile size in a photographic grain range', () => {
    expect(FILM_GRAIN.tileSize).toBeGreaterThanOrEqual(128)
    expect(FILM_GRAIN.tileSize).toBeLessThanOrEqual(256)
    expect(FILM_GRAIN.opacity).toBeGreaterThan(0)
    expect(FILM_GRAIN.opacity).toBeLessThan(0.12)
  })
})