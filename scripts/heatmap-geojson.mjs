/**
 * Turns a private location export into the two coarse density grids of the photo map's heatmap.
 * Usage: node scripts/heatmap-geojson.mjs <points.json> <tracks.json>
 *   points.json: [[lng, lat, weight], ...]   tracks.json: [[[lng, lat], ...], ...]
 *
 * The exports are exact routes, so they stay outside this public repository. Only grid cells with
 * a weight leave this script: no routes, order, times or exact places.
 */
import {readFileSync, writeFileSync} from 'node:fs'

const FAR = {file: 'heatmap-far', cells: 2 ** 15} // About 930 m in New York.
const NEAR = {file: 'heatmap-near', cells: 400_000} // About 75 m in New York, and 50 m in Alaska.
/** Tracks are sampled this often per cell, so a route fills every cell it crosses. */
const SAMPLES_PER_CELL = 8
const MAX_POINT_WEIGHT = 122

const [points, tracks] = process.argv.slice(2).map((path) => JSON.parse(readFileSync(path, 'utf8')))

// The grids are square on the map (Web Mercator), so the glow is even at every latitude.
const column = (lng) => lng / 360 + 0.5
const row = (lat) => 0.5 - Math.asinh(Math.tan(lat * Math.PI / 180)) / (2 * Math.PI)
const latitude = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI

function grid({file, cells}, decimals) {
  const weights = new Map()
  const key = (x, y) => `${Math.floor(y * cells)} ${Math.floor(x * cells)}`
  return {
    has: (x, y) => weights.has(key(x, y)),
    add: (x, y, weight) => weights.set(key(x, y), (weights.get(key(x, y)) ?? 0) + weight),
    write() {
      const round = (value, digits) => Number(value.toFixed(digits))
      // Rounded to steps of about 12%, and one MultiPoint per weight in map order: small files.
      const byWeight = new Map()
      const inOrder = [...weights].map(([place, weight]) => [...place.split(' ').map(Number), weight])
        .sort(([rowA, columnA], [rowB, columnB]) => rowA - rowB || columnA - columnB)
      for (const [y, x, weight] of inOrder) {
        const step = Number((1.12 ** Math.round(Math.log(weight) / Math.log(1.12))).toPrecision(2))
        if (!byWeight.has(step)) byWeight.set(step, [])
        byWeight.get(step).push([
          round(((x + 0.5) / cells - 0.5) * 360, decimals),
          round(latitude((y + 0.5) / cells), decimals),
        ])
      }
      writeFileSync(new URL(`../src/data/${file}.geo.json`, import.meta.url), JSON.stringify({
        type: 'FeatureCollection',
        features: [...byWeight].sort(([a], [b]) => a - b).map(([weight, coordinates], id) => ({
          type: 'Feature',
          id,
          properties: {weight},
          geometry: {type: 'MultiPoint', coordinates},
        })),
      }))
    },
  }
}

// From far away: the points, on a log scale that keeps small regions vivid next to New York.
const far = grid(FAR, 3)
for (const [lng, lat, weight] of points) {
  far.add(column(lng), row(lat), Math.log1p(weight) / Math.log1p(MAX_POINT_WEIGHT))
}
far.write()

// Up close: how often a route crosses each cell.
const near = grid(NEAR, 4)
for (const track of tracks) {
  track.slice(1).forEach(([lng, lat], index) => {
    const [fromX, fromY] = [column(track[index][0]), row(track[index][1])]
    const [stepX, stepY] = [column(lng) - fromX, row(lat) - fromY]
    const length = Math.hypot(stepX, stepY) * NEAR.cells
    const samples = Math.ceil(length * SAMPLES_PER_CELL)
    for (let i = 0; i < samples; i++) {
      const along = (i + 0.5) / samples
      near.add(fromX + stepX * along, fromY + stepY * along, length / samples)
    }
  })
}
for (const [lng, lat] of points) {
  if (!near.has(column(lng), row(lat))) near.add(column(lng), row(lat), 1)
}
near.write()
