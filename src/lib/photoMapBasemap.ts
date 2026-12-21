import {tileLayer, type Map, type TileLayer} from 'leaflet'

export const PHOTO_MAP_MAX_ZOOM = 19

export const ESRI_IMAGERY_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
export const ESRI_LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'
export const ESRI_ATTRIBUTION_URL = 'https://www.esri.com/'
export const ESRI_ATTRIBUTION = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>'

const LABELS_PANE = 'photo-map-labels'

export function addPhotoMapSatelliteBasemap(
  map: Map,
  options?: {labels?: boolean; labelOpacity?: number},
): {imagery: TileLayer; labels: TileLayer | null} {
  const imagery = tileLayer(ESRI_IMAGERY_URL, {
    attribution: ESRI_ATTRIBUTION,
    maxZoom: PHOTO_MAP_MAX_ZOOM,
  })
  imagery.addTo(map)

  let labels: TileLayer | null = null
  if (options?.labels !== false) {
    if (!map.getPane(LABELS_PANE)) {
      const pane = map.createPane(LABELS_PANE)
      pane.style.zIndex = '360'
      pane.style.pointerEvents = 'none'
    }
    labels = tileLayer(ESRI_LABELS_URL, {
      maxZoom: PHOTO_MAP_MAX_ZOOM,
      opacity: options?.labelOpacity ?? 0.44,
      pane: LABELS_PANE,
    })
    labels.addTo(map)
  }

  return {imagery, labels}
}