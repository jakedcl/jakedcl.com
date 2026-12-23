import {HeatLayer} from 'leaflet.heat'
import {
  canvas,
  layerGroup,
  polyline,
  type Layer,
  type LatLngTuple,
  type Map as LeafletMap,
} from 'leaflet'

import type {PhotoLocation} from '@/lib/photoLocation'

export const HEATMAP_POINTS_URL = '/data/heatmap-points.json'
export const HEATMAP_TRACKS_URL = '/data/heatmap-tracks.json'

export type HeatmapPointCell = [lng: number, lat: number, weight: number]
export type HeatmapTrack = [lng: number, lat: number][]

const MAX_GRID_WEIGHT = 122
const PHOTO_HEAT_BASE = 7
const PHOTO_HEAT_STACK = 4
const PHOTO_BUCKET_DECIMALS = 4
const TRACKS_BLEND_START = 11
const TRACKS_BLEND_END = 14.5

/** Electric fire/plasma ramp tuned for Esri satellite (no pale muddy edges). */
const HEAT_GRADIENT = {
  0.0: 'rgba(0, 0, 0, 0)',
  0.06: 'rgba(110, 0, 215, 0.92)',
  0.22: 'rgba(255, 20, 120, 0.98)',
  0.4: '#ff3344',
  0.58: '#ff6a00',
  0.78: '#ffd824',
  1.0: '#ffffff',
} as const

let dataPromise: Promise<[HeatmapPointCell[], HeatmapTrack[]]> | null = null

export function loadPhotoMapHeatmapData(): Promise<[HeatmapPointCell[], HeatmapTrack[]]> {
  if (!dataPromise) {
    dataPromise = Promise.all([
      fetch(HEATMAP_POINTS_URL).then((response) => {
        if (!response.ok) throw new Error('heatmap-points')
        return response.json() as Promise<HeatmapPointCell[]>
      }),
      fetch(HEATMAP_TRACKS_URL).then((response) => {
        if (!response.ok) throw new Error('heatmap-tracks')
        return response.json() as Promise<HeatmapTrack[]>
      }),
    ])
  }
  return dataPromise
}

/** Log scaling keeps smaller regions vivid next to NYC’s heavy grid weights. */
function scaledIntensity(weight: number): number {
  return Math.log1p(weight) / Math.log1p(MAX_GRID_WEIGHT)
}

function pointsToHeatLatLngs(cells: HeatmapPointCell[]): LatLngTuple[] {
  return cells.map(([lng, lat, weight]) => [lat, lng, scaledIntensity(weight)])
}

function photoLocationsToHeatLatLngs(locations: PhotoLocation[]): LatLngTuple[] {
  const buckets = new Map<string, {lat: number; lng: number; count: number}>()
  for (const {lat, lng} of locations) {
    const key = `${lat.toFixed(PHOTO_BUCKET_DECIMALS)}:${lng.toFixed(PHOTO_BUCKET_DECIMALS)}`
    const bucket = buckets.get(key)
    if (bucket) bucket.count += 1
    else buckets.set(key, {lat, lng, count: 1})
  }
  return [...buckets.values()].map(({lat, lng, count}) => {
    const weight = PHOTO_HEAT_BASE + PHOTO_HEAT_STACK * Math.sqrt(count)
    return [lat, lng, scaledIntensity(weight)]
  })
}

function mergedHeatLatLngs(cells: HeatmapPointCell[], photoLocations: PhotoLocation[]): LatLngTuple[] {
  return [...pointsToHeatLatLngs(cells), ...photoLocationsToHeatLatLngs(photoLocations)]
}

function trackLatLngs(track: HeatmapTrack): LatLngTuple[] {
  return track.map(([lng, lat]) => [lat, lng])
}

function blendMix(zoom: number): number {
  if (zoom <= TRACKS_BLEND_START) return 0
  if (zoom >= TRACKS_BLEND_END) return 1
  const t = (zoom - TRACKS_BLEND_START) / (TRACKS_BLEND_END - TRACKS_BLEND_START)
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function clamp(zoom: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, zoom))
}

/** Tight radius/blur at continent scale; grows gently toward street zoom. */
function heatPaintForZoom(zoom: number): {radius: number; blur: number; minOpacity: number; max: number} {
  const z = zoom

  if (z <= 5) {
    const t = (z - 1) / 4
    return {
      radius: lerp(6, 9, t),
      blur: lerp(6, 10, t),
      minOpacity: lerp(0.42, 0.36, t),
      max: lerp(0.28, 0.36, t),
    }
  }

  if (z <= 10) {
    const t = (z - 6) / 4
    return {
      radius: lerp(9, 13, t),
      blur: lerp(9, 12, t),
      minOpacity: lerp(0.34, 0.24, t),
      max: lerp(0.38, 0.62, t),
    }
  }

  if (z < TRACKS_BLEND_START) {
    const t = (z - 10) / (TRACKS_BLEND_START - 10)
    return {
      radius: lerp(14, 18, t),
      blur: lerp(12, 15, t),
      minOpacity: lerp(0.22, 0.16, t),
      max: lerp(0.68, 0.82, t),
    }
  }

  if (z < TRACKS_BLEND_END) {
    const t = (z - TRACKS_BLEND_START) / (TRACKS_BLEND_END - TRACKS_BLEND_START)
    return {
      radius: lerp(18, 20, t),
      blur: lerp(15, 16, t),
      minOpacity: lerp(0.16, 0.12, t),
      max: lerp(0.85, 0.95, t),
    }
  }

  return {radius: 20, blur: 16, minOpacity: 0.12, max: 1}
}

export type PhotoMapHeatmapHandle = {
  setEnabled: (on: boolean) => void
  destroy: () => void
}

export function attachPhotoMapHeatmap(
  map: LeafletMap,
  cells: HeatmapPointCell[],
  tracks: HeatmapTrack[],
  photoLocations: PhotoLocation[] = [],
): PhotoMapHeatmapHandle {
  const paneId = 'photo-heatmap'
  if (!map.getPane(paneId)) {
    const pane = map.createPane(paneId)
    pane.style.zIndex = '350'
    pane.style.pointerEvents = 'none'
  }

  const initialPaint = heatPaintForZoom(clamp(map.getZoom(), 1, 19))
  const heat = new HeatLayer(mergedHeatLatLngs(cells, photoLocations), {
    pane: paneId,
    gradient: {...HEAT_GRADIENT},
    ...initialPaint,
  }) as HeatLayer & Layer
  heat.addTo(map)

  const trackRenderer = canvas({pane: paneId, padding: 0.5})
  const glowTracks = layerGroup()
  const coreTracks = layerGroup()

  for (const track of tracks) {
    const latlngs = trackLatLngs(track)
    polyline(latlngs, {
      pane: paneId,
      renderer: trackRenderer,
      color: '#ff2d88',
      weight: 11,
      opacity: 0.24,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(glowTracks)
    polyline(latlngs, {
      pane: paneId,
      renderer: trackRenderer,
      color: '#fffaeb',
      weight: 3,
      opacity: 0.62,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(coreTracks)
  }

  glowTracks.addTo(map)
  coreTracks.addTo(map)

  let enabled = true

  const trackCanvas = () => {
    const container = (trackRenderer as typeof trackRenderer & {_container?: HTMLElement})._container
    return container ?? null
  }

  const heatCanvas = () => (heat as HeatLayer & {_canvas?: HTMLCanvasElement})._canvas ?? null

  const applyZoomBlend = () => {
    const zoom = clamp(map.getZoom(), 1, 19)
    const mix = enabled ? blendMix(zoom) : 0
    heatCanvas()?.style.setProperty('opacity', enabled ? String(1 - mix) : '0')
    heat.setOptions({...heatPaintForZoom(zoom)})
    trackCanvas()?.style.setProperty('opacity', enabled ? String(mix) : '0')
  }

  applyZoomBlend()
  map.on('zoomend', applyZoomBlend)
  map.on('zoom', applyZoomBlend)

  return {
    setEnabled(on: boolean) {
      enabled = on
      applyZoomBlend()
    },
    destroy() {
      map.off('zoomend', applyZoomBlend)
      map.off('zoom', applyZoomBlend)
      heat.remove()
      glowTracks.remove()
      coreTracks.remove()
      trackRenderer.remove()
    },
  }
}
