import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from 'maplibre-gl'

import type {Point} from '@/lib/photoMapView'

/**
 * Two coarse density grids from scripts/heatmap-geojson.mjs. The import address carries a content
 * hash, so browsers keep the files. MapLibre reads them in its worker.
 */
const GRIDS = {
  far: new URL('../data/heatmap-far.geo.json', import.meta.url).href,
  near: new URL('../data/heatmap-near.geo.json', import.meta.url).href,
}
/** The near grid takes over at this zoom, and is prepared one zoom earlier. */
const NEAR_ZOOM = 8

const PHOTO_HEAT = 0.45
const PHOTO_BUCKET_DECIMALS = 4
/** Feature ids below this belong to the grids. */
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

const WEIGHT: ExpressionSpecification = ['get', 'weight']
/** Up close the glow gathers where the routes repeat most, and single trips are only a tint. */
const NEAR_WEIGHT: ExpressionSpecification = [
  'interpolate', ['linear'], ['zoom'], 10, ['*', 0.144, WEIGHT], 14.5, ['^', WEIGHT, 0.8],
]
/**
 * From zoom 14 the glow is as wide as 1.6 grid cells and doubles with every zoom like the map, so
 * the cells always melt together: it never turns into dots or lines.
 */
const RADIUS: ExpressionSpecification = [
  'interpolate', ['exponential', 2], ['zoom'], 0, 8, 3, 18, 6, 18, 10, 20, 14, 34, 18, 544,
]
const INTENSITY: ExpressionSpecification = [
  'interpolate', ['linear'], ['zoom'], 0, 0.003, 3, 0.009, 6, 0.022, 10, 0.1, 14.5, 0.0095,
]

/** Layer ids with the opacity that turns them on. The satellite picture stays readable up close. */
const LAYERS = [
  ['heat-far', ['step', ['zoom'], 0.9, NEAR_ZOOM, 0]],
  ['heat-near', ['interpolate', ['linear'], ['zoom'], NEAR_ZOOM - 0.01, 0, NEAR_ZOOM, 0.9, 13, 0.85, 15.5, 0.65]],
] as const satisfies [string, DataDrivenPropertyValueSpecification<number>][]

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
    properties: {weight: PHOTO_HEAT * Math.sqrt(count)},
    geometry: {type: 'Point' as const, coordinates: point},
  }))
}

export function setPhotoMapHeatmap(map: MapLibreMap, on: boolean) {
  for (const [id, opacity] of LAYERS) {
    if (map.getLayer(id)) map.setPaintProperty(id, 'heatmap-opacity', on ? opacity : 0)
  }
}

/** Adds the glow under the layer `below`. */
export function addPhotoMapHeatmap(map: MapLibreMap, photoPoints: Point[], on: boolean, below: string) {
  const photos = photoHeat(photoPoints)
  for (const [grid, id] of [['far', 'heat-far'], ['near', 'heat-near']] as const) {
    map.addSource(id, {type: 'geojson', data: GRIDS[grid], maxzoom: grid === 'far' ? NEAR_ZOOM - 1 : 12, buffer: 0})
    void map.getSource<GeoJSONSource>(id)?.updateData({add: photos})
    map.addLayer({
      id,
      type: 'heatmap',
      source: id,
      ...(grid === 'far' ? {maxzoom: NEAR_ZOOM + 1} : {minzoom: NEAR_ZOOM - 1}),
      paint: {
        'heatmap-weight': grid === 'far' ? WEIGHT : NEAR_WEIGHT,
        'heatmap-color': HEAT_COLOR,
        'heatmap-radius': RADIUS,
        'heatmap-intensity': INTENSITY,
        'heatmap-opacity': 0,
        'heatmap-opacity-transition': {duration: 500, delay: 0},
      },
    }, below)
  }
  setPhotoMapHeatmap(map, on)
}
