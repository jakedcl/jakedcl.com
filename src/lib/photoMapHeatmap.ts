import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from 'maplibre-gl'

import type {Point} from '@/lib/photoMapView'

// GeoJSON files, so MapLibre reads and prepares them in its worker (scripts/heatmap-geojson.mjs).
const POINTS_URL = '/data/heatmap-points.geo.json'
const TRACKS_URL = '/data/heatmap-tracks.geo.json'

const MAX_GRID_WEIGHT = 122
const PHOTO_HEAT_BASE = 7
const PHOTO_HEAT_STACK = 4
const PHOTO_BUCKET_DECIMALS = 4
/** Feature ids below this are the weights in the points file. */
const PHOTO_FEATURE_ID = 1000

/**
 * Electric fire/plasma ramp tuned for Esri satellite (no pale muddy edges). The steps widen toward
 * the top, because New York alone holds more points than all the small places together.
 */
const HEAT_COLOR: ExpressionSpecification = [
  'interpolate', ['linear'], ['heatmap-density'],
  0, 'rgba(110, 0, 215, 0)',
  0.012, 'rgba(120, 0, 225, 0.55)',
  0.035, 'rgba(255, 20, 120, 0.66)',
  0.08, 'rgba(255, 51, 68, 0.8)',
  0.18, 'rgba(255, 106, 0, 0.88)',
  0.45, 'rgba(255, 216, 36, 0.94)',
  1, '#fff8dc',
]

/** Log scaling keeps smaller regions vivid next to NYC’s heavy grid weights. */
const HEAT_WEIGHT: ExpressionSpecification = [
  '/', ['ln', ['+', 1, ['get', 'weight']]], Math.log1p(MAX_GRID_WEIGHT),
]

/** Places glow from far away; up close the glow gives way to the tracks themselves. */
const HEAT_OPACITY: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 0, 0.95, 10, 0.85, 11.75, 0.5, 13.5, 0]
const trackOpacity = (full: number): ExpressionSpecification =>
  ['interpolate', ['linear'], ['zoom'], 10, 0, 11.75, full / 2, 13.5, full]

/** Layer ids with the opacity property that turns them on and off. */
const LAYERS = [
  ['heat', 'heatmap-opacity', HEAT_OPACITY],
  ['track-glow', 'line-opacity', trackOpacity(0.3)],
  ['track-core', 'line-opacity', trackOpacity(0.7)],
] as const satisfies [string, string, DataDrivenPropertyValueSpecification<number>][]

function photoHeat(points: Point[]) {
  const buckets = new Map<string, {point: Point; count: number}>()
  for (const point of points) {
    const key = point.map((value) => value.toFixed(PHOTO_BUCKET_DECIMALS)).join()
    const bucket = buckets.get(key)
    if (bucket) bucket.count += 1
    else buckets.set(key, {point, count: 1})
  }
  return [...buckets.values()].map(({point, count}, index) => ({
    type: 'Feature' as const,
    id: PHOTO_FEATURE_ID + index,
    properties: {weight: PHOTO_HEAT_BASE + PHOTO_HEAT_STACK * Math.sqrt(count)},
    geometry: {type: 'Point' as const, coordinates: point},
  }))
}

export function setPhotoMapHeatmap(map: MapLibreMap, on: boolean) {
  for (const [id, property, opacity] of LAYERS) {
    if (map.getLayer(id)) map.setPaintProperty(id, property, on ? opacity : 0)
  }
}

/** Adds the glow and the tracks under the layer `below`. */
export function addPhotoMapHeatmap(map: MapLibreMap, photoPoints: Point[], on: boolean, below: string) {
  map.addSource('heat', {type: 'geojson', data: POINTS_URL, maxzoom: 12, buffer: 64})
  map.addSource('tracks', {type: 'geojson', data: TRACKS_URL, maxzoom: 14, tolerance: 0.6})
  void map.getSource<GeoJSONSource>('heat')?.updateData({add: photoHeat(photoPoints)})

  map.addLayer({
    id: 'heat',
    type: 'heatmap',
    source: 'heat',
    maxzoom: 13.5,
    paint: {
      'heatmap-weight': HEAT_WEIGHT,
      'heatmap-color': HEAT_COLOR,
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 8, 3, 18, 6, 18, 10, 20, 13, 28],
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0.003, 3, 0.009, 6, 0.022, 10, 0.1, 13, 0.3],
      'heatmap-opacity': 0,
      'heatmap-opacity-transition': {duration: 500, delay: 0},
    },
  }, below)
  for (const [id, color, width] of [['track-glow', '#ff2d88', 11], ['track-core', '#fffaeb', 2.5]] as const) {
    map.addLayer({
      id,
      type: 'line',
      source: 'tracks',
      minzoom: 10,
      layout: {'line-cap': 'round', 'line-join': 'round'},
      paint: {
        'line-color': color,
        'line-width': width,
        'line-blur': id === 'track-glow' ? 6 : 0.5,
        'line-opacity': 0,
        'line-opacity-transition': {duration: 500, delay: 0},
      },
    }, below)
  }
  setPhotoMapHeatmap(map, on)
}
