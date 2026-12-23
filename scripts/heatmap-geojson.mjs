/**
 * Turns the heatmap exports into GeoJSON, which MapLibre reads in its own worker.
 * Usage: node scripts/heatmap-geojson.mjs <points.json> <tracks.json>
 *   points.json: [[lng, lat, weight], ...]   tracks.json: [[[lng, lat], ...], ...]
 * Writes public/data/heatmap-points.geo.json and public/data/heatmap-tracks.geo.json.
 */
import {readFileSync, writeFileSync} from 'node:fs'

const [points, tracks] = process.argv.slice(2).map((path) => JSON.parse(readFileSync(path, 'utf8')))
const out = (name) => new URL(`../public/data/heatmap-${name}.geo.json`, import.meta.url)

// One MultiPoint per weight keeps the file as small as the export.
const byWeight = new Map()
for (const [lng, lat, weight] of points) {
  if (!byWeight.has(weight)) byWeight.set(weight, [])
  byWeight.get(weight).push([lng, lat])
}
writeFileSync(out('points'), JSON.stringify({
  type: 'FeatureCollection',
  features: [...byWeight].map(([weight, coordinates]) => ({
    type: 'Feature',
    id: weight,
    properties: {weight},
    geometry: {type: 'MultiPoint', coordinates},
  })),
}))
writeFileSync(out('tracks'), JSON.stringify({
  type: 'Feature',
  properties: {},
  geometry: {type: 'MultiLineString', coordinates: tracks},
}))
