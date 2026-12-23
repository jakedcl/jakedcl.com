const ESRI_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services'

export const ESRI_IMAGERY_URL = `${ESRI_TILES}/World_Imagery/MapServer/tile/{z}/{y}/{x}`
export const ESRI_LABELS_URL = `${ESRI_TILES}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`
export const ESRI_ATTRIBUTION_URL = 'https://www.esri.com/'

export function esriTile(url: string, z: number, x: number, y: number): string {
  return url.replace('{z}', String(z)).replace('{y}', String(y)).replace('{x}', String(x))
}
