import {HeatLayer} from 'leaflet.heat'
import {
  canvas,
  layerGroup,
  polyline,
  type Layer,
  type LatLngTuple,
  type Map as LeafletMap,
} from 'leaflet'

export const HEATMAP_POINTS_URL = '/data/heatmap-points.json'
export const HEATMAP_TRACKS_URL = '/data/heatmap-tracks.json'

export type HeatmapPointCell = [lng: number, lat: number, weight: number]
export type HeatmapTrack = [lng: number, lat: number][]

const MAX_GRID_WEIGHT = 122
const TRACKS_BLEND_START = 11
const TRACKS_BLEND_END = 14.5

const HEAT_GRADIENT = {
  0.0: 'rgba(67, 20, 145, 0)',
  0.12: 'rgba(67, 20, 145, 0.35)',
  0.32: 'rgba(217, 38, 114, 0.75)',
  0.52: '#ff6b1a',
  0.74: '#ffd43b',
  1.0: '#fff7cc',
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

function scaledIntensity(weight: number): number {
  return Math.sqrt(weight) / Math.sqrt(MAX_GRID_WEIGHT)
}

function pointsToHeatLatLngs(cells: HeatmapPointCell[]): LatLngTuple[] {
  return cells.map(([lng, lat, weight]) => [lat, lng, scaledIntensity(weight)])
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

function heatRadiusForZoom(zoom: number): {radius: number; blur: number} {
  if (zoom <= 6) return {radius: 30, blur: 26}
  if (zoom <= 9) return {radius: 26, blur: 22}
  if (zoom <= 12) return {radius: 22, blur: 18}
  return {radius: 18, blur: 14}
}

export type PhotoMapHeatmapHandle = {
  setEnabled: (on: boolean) => void
  destroy: () => void
}

export function attachPhotoMapHeatmap(
  map: LeafletMap,
  cells: HeatmapPointCell[],
  tracks: HeatmapTrack[],
): PhotoMapHeatmapHandle {
  const paneId = 'photo-heatmap'
  if (!map.getPane(paneId)) {
    const pane = map.createPane(paneId)
    pane.style.zIndex = '350'
    pane.style.pointerEvents = 'none'
  }

  const heat = new HeatLayer(pointsToHeatLatLngs(cells), {
    pane: paneId,
    minOpacity: 0.08,
    max: 1,
    gradient: {...HEAT_GRADIENT},
    ...heatRadiusForZoom(map.getZoom()),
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
      color: '#ff4d94',
      weight: 9,
      opacity: 0.14,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(glowTracks)
    polyline(latlngs, {
      pane: paneId,
      renderer: trackRenderer,
      color: '#fff4c2',
      weight: 2.5,
      opacity: 0.42,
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
    const zoom = map.getZoom()
    const mix = enabled ? blendMix(zoom) : 0
    heatCanvas()?.style.setProperty('opacity', enabled ? String(1 - mix) : '0')
    heat.setOptions({...heatRadiusForZoom(zoom)})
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
    },
  }
}