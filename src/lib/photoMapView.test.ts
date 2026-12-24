import {describe, expect, it} from 'vitest'

import {
  acrossDateLine, cameraFor, facingTest, globeZoom, groupPhotos, mapTiles, openingCamera, openingTiles, unitVector,
  zoomAtLatitude, type Point,
} from './photoMapView'

const size = {width: 1100, height: 880}
const padding = {top: 40, right: 40, bottom: 40, left: 40}

describe('photo map view', () => {
  it('keeps places on both sides of the date line together', () => {
    const {center, zoom} = cameraFor([[179, 0], [-179, 0]], size, padding, 14)
    expect(center[0]).toBeCloseTo(180)
    expect(zoom).toBeGreaterThan(7)
    expect(acrossDateLine([[-75, 40], [-120, 40]])).toEqual([[-75, 40], [-120, 40]])
  })

  it('limits the zoom for a single place and centers it between the paddings', () => {
    const camera = cameraFor([[-74, 40.7]], size, {...padding, bottom: 240}, 14)
    expect(camera.zoom).toBe(14)
    expect(camera.offset).toEqual([0, -100])
  })

  it('opens on North America, or on the photos when none are there', () => {
    expect(openingCamera([[-74, 40.7]], size)).toMatchObject({center: [-97.7, 43.5], zoom: 3})
    expect(openingCamera([[10, 45], [12, 43]], size).center[0]).toBeCloseTo(11)
  })

  it('fits the whole globe below the opening zoom on every screen', () => {
    for (const [width, height] of [[320, 580], [390, 786], [768, 966], [1093, 900], [1573, 1080], [2300, 1440]]) {
      const {center, zoom} = openingCamera([[-90, 40]], {width, height})
      expect(zoomAtLatitude(globeZoom({width, height}), center[1]) + 0.35).toBeLessThan(zoom)
    }
  })

  it('covers a still map with tiles, also across the date line', () => {
    const tiles = mapTiles([179.999, 0], 3, {x: 120, y: 90})
    expect(tiles.map(({x}) => x)).toEqual([7, 0, 7, 0])
    expect(Math.min(...tiles.map(({left}) => left))).toBeLessThanOrEqual(-120)
    expect(Math.max(...tiles.map(({left}) => left + 256))).toBeGreaterThanOrEqual(120)
  })

  it('hides places on the far side of the Earth', () => {
    const faces = facingTest([-97, 43], 1.7, 900)
    expect(faces(unitVector([-74, 40]))).toBe(true)
    expect(faces(unitVector([100, -30]))).toBe(false)
    expect(facingTest([-74, 40.7], 16, 900)(unitVector([-74.001, 40.701]))).toBe(true)
  })

  it('keeps the cover of a group when the group comes apart', () => {
    const points: Point[] = [[-74, 40.7], [-74.02, 40.71], [-73.5, 41], [-122, 37], [-122.01, 37.01]]
    const groups = groupPhotos(points.map((point, index) => ({index, point})))
    for (let zoom = 0; zoom < 18; zoom++) {
      const [before, after] = [groups.at(zoom), groups.at(zoom + 1)]
      expect(before.groups.flatMap(({members}) => members).sort()).toEqual([0, 1, 2, 3, 4])
      const covers = after.groups.map(({cover}) => cover)
      for (const {cover} of before.groups) expect(covers).toContain(cover)
    }
    expect(groups.at(3.2)).toBe(groups.at(3.8))
    expect(groups.zoomFor(1, 3)).toBeGreaterThan(7)
  })
})

it('asks early for a handful of opening tiles, not a whole map', () => {
  for (const {tiles} of openingTiles()) {
    expect(tiles.length).toBeGreaterThan(4)
    expect(tiles.length).toBeLessThanOrEqual(24)
  }
})
