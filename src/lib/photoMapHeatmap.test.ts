import {readFileSync, statSync} from 'node:fs'

import type {Map as MapLibreMap} from 'maplibre-gl'
import {describe, expect, it, vi} from 'vitest'

import {addPhotoMapHeatmap} from './photoMapHeatmap'

const file = (name: string) => new URL(`../data/heatmap-${name}.geo.json`, import.meta.url)
const EARTH_METERS = 40_075_016

describe('the heatmap data', () => {
  // Bytes before compression. The far grid is part of opening the map; the near one loads later.
  it.each([
    ['far', 2 ** 15, 40_000],
    ['near', 400_000, 600_000],
  ])('%s: only a coarse grid of weights, and small', (name, cells, limit) => {
    expect(statSync(file(name)).size).toBeLessThan(limit)
    const {features} = JSON.parse(readFileSync(file(name), 'utf8'))
    for (const {properties, geometry} of features) {
      expect(geometry.type).toBe('MultiPoint')
      expect(Object.keys(properties)).toEqual(['weight'])
    }
    // Every place is a grid cell, at least 50 m wide, never an exact position.
    const columns = features.flatMap(({geometry}: {geometry: {coordinates: [number, number][]}}) =>
      geometry.coordinates.map(([lng]) => (lng / 360 + 0.5) * cells - 0.5))
    expect(Math.max(...columns.map((column: number) => Math.abs(column - Math.round(column))))).toBeLessThan(0.1)
    const latitudes = features.flatMap(({geometry}: {geometry: {coordinates: [number, number][]}}) =>
      geometry.coordinates.map(([, lat]) => Math.abs(lat)))
    expect(EARTH_METERS * Math.cos(Math.max(...latitudes) * Math.PI / 180) / cells).toBeGreaterThan(50)
  })
})

it('draws the heatmap as a glow at every zoom, without lines', () => {
  const layers: {type: string; minzoom?: number; maxzoom?: number}[] = []
  const map = {
    addSource: vi.fn(),
    getSource: vi.fn(),
    addLayer: (layer: (typeof layers)[number]) => layers.push(layer),
    getLayer: vi.fn(),
    setPaintProperty: vi.fn(),
  } as unknown as MapLibreMap
  addPhotoMapHeatmap(map, 'far', [[-74, 40.7]], true, 'place-names')
  addPhotoMapHeatmap(map, 'near', [[-74, 40.7]], true, 'place-names')
  expect(new Set(layers.map(({type}) => type))).toEqual(new Set(['heatmap']))
  for (let zoom = 0; zoom <= 18; zoom++) {
    expect(layers.some(({minzoom = 0, maxzoom = 24}) => zoom >= minzoom && zoom < maxzoom)).toBe(true)
  }
})
