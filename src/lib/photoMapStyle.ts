import type {StyleSpecification} from 'maplibre-gl'

import {ESRI_IMAGERY_URL, ESRI_LABELS_URL} from '@/lib/photoMapBasemap'

/** Esri has no pictures below this tile level. */
const ESRI_MAX_LEVEL = 19

export const IMAGERY = 'imagery'
export const PLACE_NAMES = 'place-names'

const esriTiles = (url: string) => ({type: 'raster' as const, tiles: [url], tileSize: 256, maxzoom: ESRI_MAX_LEVEL})

/** Esri satellite pictures on a globe, darker and less saturated so the photos stand out. */
export const PHOTO_MAP_STYLE: StyleSpecification = {
  version: 8,
  projection: {type: 'globe'},
  sources: {
    [IMAGERY]: esriTiles(ESRI_IMAGERY_URL),
    [PLACE_NAMES]: esriTiles(ESRI_LABELS_URL),
  },
  sky: {
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 4, 0.8, 6, 0],
  },
  layers: [
    {id: 'ground', type: 'background', paint: {'background-color': '#0b1b26'}},
    {
      id: IMAGERY,
      type: 'raster',
      source: IMAGERY,
      paint: {
        // Brighter up close, where forests and water are dark enough by themselves.
        'raster-brightness-max': ['interpolate', ['linear'], ['zoom'], 5, 0.74, 11, 0.95],
        'raster-saturation': -0.22,
        'raster-contrast': 0.06,
        'raster-fade-duration': 350,
      },
    },
    {
      id: PLACE_NAMES,
      type: 'raster',
      source: PLACE_NAMES,
      paint: {'raster-opacity': 0.5, 'raster-fade-duration': 350},
    },
  ],
}
