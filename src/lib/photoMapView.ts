import Supercluster from 'supercluster'

import type {PhotoLocation} from '@/lib/photoLocation'

/** MapLibre counts zoom in 512px tiles, so its zoom is one less than the Esri tile level. */
export const PHOTO_MAP_MAX_ZOOM = 18
/** Zoom for a single place: opened from the viewer, and the closest a pressed group zooms in one go. */
export const PLACE_ZOOM = 12
export const GROUP_ZOOM = 14
export const PHOTO_ZOOM = 15

const MAX_LATITUDE = 85.05112878
const TILE_PX = 512
/** MapLibre's camera sits this many map heights above the ground. */
const CAMERA_HEIGHTS = 1.5

/** Where the map opens, by map width: the last entry that fits. North America on wide maps, the central and eastern US on phones. */
const DEFAULT_VIEWS: {minWidth: number; center: [lng: number, lat: number]; zoom: number}[] = [
  {minWidth: 0, center: [-85.5, 40.5], zoom: 3}, // Farther east, so New York stays on small phones.
  {minWidth: 430, center: [-89.3, 40.5], zoom: 3},
  {minWidth: 700, center: [-97.7, 43.5], zoom: 3},
  {minWidth: 2200, center: [-97.7, 43.5], zoom: 4},
]

export type Point = [lng: number, lat: number]
export type Size = {width: number; height: number}
export type Padding = {top: number; right: number; bottom: number; left: number}
export type Camera = {center: Point; zoom: number; offset: [x: number, y: number]}
type Vector = [number, number, number]

const radians = (degrees: number) => degrees * Math.PI / 180
const mercatorY = (lat: number) => 0.5 - Math.asinh(Math.tan(radians(lat))) / (2 * Math.PI)
const latitudeAt = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI

export function mapPoint({lat, lng}: PhotoLocation): Point {
  return [lng, Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat))]
}

export function longitudeNear(lng: number, reference: number): number {
  return lng + 360 * Math.round((reference - lng) / 360)
}

/** Shifts longitudes so nearby places on either side of the date line stay together. */
export function acrossDateLine(points: Point[]): Point[] {
  const longitudes = points.map(([lng]) => lng).sort((a, b) => a - b)
  let start = longitudes[0]
  let widestGap = start + 360 - longitudes[longitudes.length - 1]
  for (let i = 1; i < longitudes.length; i++) {
    const gap = longitudes[i] - longitudes[i - 1]
    if (gap > widestGap) {
      widestGap = gap
      start = longitudes[i]
    }
  }
  return points.map(([lng, lat]) => [lng < start ? lng + 360 : lng, lat])
}

/** The closest view that shows every point inside the padding. */
export function cameraFor(points: Point[], {width, height}: Size, padding: Padding, maxZoom: number): Camera {
  const xs = acrossDateLine(points).map(([lng]) => lng / 360)
  const ys = points.map(([, lat]) => mercatorY(lat))
  const left = xs.reduce((a, b) => Math.min(a, b))
  const right = xs.reduce((a, b) => Math.max(a, b))
  const top = ys.reduce((a, b) => Math.min(a, b))
  const bottom = ys.reduce((a, b) => Math.max(a, b))
  const zoom = Math.log2(Math.min(
    Math.max(1, width - padding.left - padding.right) / (right - left),
    Math.max(1, height - padding.top - padding.bottom) / (bottom - top),
  ) / TILE_PX)
  return {
    center: [(left + right) / 2 * 360, latitudeAt((top + bottom) / 2)],
    zoom: Math.min(maxZoom, zoom),
    offset: [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2],
  }
}

/** The satellite tiles in the middle of the opening view, by screen width, so the page can ask for them before the map runs. */
export function openingTiles(): {media: string; tiles: {z: number; x: number; y: number}[]}[] {
  const tiles = (width: number, reach: {x: number; y: number}) => {
    const {center, zoom} = DEFAULT_VIEWS.findLast(({minWidth}) => width >= minWidth) ?? DEFAULT_VIEWS[0]
    return mapTiles(center, zoom + 1, reach).map(({z, x, y}) => ({z, x, y}))
  }
  return [
    {media: '(max-width: 699px)', tiles: tiles(390, {x: 180, y: 300})},
    // Very large maps open closer, on other tiles.
    {media: '(min-width: 900px) and (max-height: 1200px)', tiles: tiles(1100, {x: 420, y: 300})},
  ]
}

export function openingCamera(points: Point[], size: Size): Camera {
  const view = DEFAULT_VIEWS.findLast(({minWidth}) => size.width >= minWidth) ?? DEFAULT_VIEWS[0]
  const {center} = view
  // On large maps the continent grows with the map, or the edge of the Earth would come into view.
  const growth = Math.log2(Math.min(size.width / 1100, size.height / 880))
  const zoom = view.zoom + (view.zoom > 3 ? 0 : Math.max(0, growth))
  const world = TILE_PX * 2 ** zoom
  const shown = points.some(([lng, lat]) =>
    Math.abs(longitudeNear(lng, center[0]) - center[0]) / 360 * world < size.width / 2 &&
    Math.abs(mercatorY(lat) - mercatorY(center[1])) * world < size.height / 2)
  return shown
    ? {center, zoom, offset: [0, 0]}
    : cameraFor(points, size, {top: 76, right: 62, bottom: 76, left: 62}, 11)
}

/** The zoom, at the equator, where the whole Earth fits the map with room for the controls. */
export function globeZoom({width, height}: Size): number {
  const camera = CAMERA_HEIGHTS * height
  const ratio = Math.min(width * 0.44, height * 0.34) / camera
  const radius = camera * (ratio ** 2 + ratio * Math.sqrt(ratio ** 2 + 1))
  return Math.log2(2 * Math.PI * radius / TILE_PX)
}

/** The same Earth size needs less zoom away from the equator, where Mercator stretches the map. */
export function zoomAtLatitude(equatorZoom: number, lat: number): number {
  return equatorZoom + Math.log2(Math.cos(radians(lat)))
}

export function unitVector([lng, lat]: Point): Vector {
  const [x, y] = [radians(lng), radians(lat)]
  return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)]
}

/** Tells which places face the viewer. Places at the very edge of the globe count as hidden. */
export function facingTest(center: Point, zoom: number, height: number): (place: Vector) => boolean {
  const [x, y, z] = unitVector(center)
  const radius = TILE_PX * 2 ** zoom / (2 * Math.PI * Math.cos(radians(center[1])))
  const horizon = radius / (radius + CAMERA_HEIGHTS * height)
  const limit = horizon + 0.2 * (1 - horizon)
  return ([a, b, c]) => a * x + b * y + c * z > limit
}

/** Photos shown as one pin. The cover never changes while the group exists, and it names the pin. */
export type PhotoGroup = {
  cover: number
  members: number[]
  point: Point
  vector: Vector
  /** The zoom where the group comes apart, or null for a single photo. */
  splitZoom: number | null
}

export type GroupLevel = {
  groups: PhotoGroup[]
  /** Photo index to the cover of its group. */
  coverOf: Map<number, number>
}

export type PhotoGroups = {
  /** The groups to show at a map zoom. The same object as long as the groups stay the same. */
  at: (zoom: number) => GroupLevel
  /** The zoom for going to a photo: where its group has come apart, or close by for a single one. */
  zoomFor: (index: number, zoom: number) => number
}

export function groupPhotos(places: {index: number; point: Point}[]): PhotoGroups {
  const maxLevel = PHOTO_MAP_MAX_ZOOM + 1
  const clusters = new Supercluster<{index: number}, Record<never, never>>({radius: 72, extent: 256, maxZoom: maxLevel})
  clusters.load(places.map(({index, point}) => ({
    type: 'Feature',
    geometry: {type: 'Point', coordinates: point},
    properties: {index},
  })))
  const levels = new Map<number, GroupLevel>()

  const at = (zoom: number) => {
    // The small margin is for flights that end a hair below a whole zoom.
    const level = Math.max(0, Math.min(maxLevel, Math.floor(zoom + 0.01) + 1))
    let found = levels.get(level)
    if (!found) {
      const groups = clusters.getClusters([-180, -90, 180, 90], level).map(({geometry, properties}): PhotoGroup => {
        const point = geometry.coordinates as Point
        const shared = {point, vector: unitVector(point)}
        if (!('cluster' in properties)) {
          return {...shared, cover: properties.index, members: [properties.index], splitZoom: null}
        }
        const {cluster_id: id, point_count: count} = properties
        const members = clusters.getLeaves(id, count).map((leaf) => leaf.properties.index)
        return {...shared, cover: members[0], members, splitZoom: clusters.getClusterExpansionZoom(id) - 1}
      })
      found = {groups, coverOf: new Map(groups.flatMap(({cover, members}) => members.map((index) => [index, cover])))}
      levels.set(level, found)
    }
    return found
  }

  return {
    at,
    zoomFor(index, zoom) {
      const {groups, coverOf} = at(zoom)
      const group = groups.find(({cover}) => cover === coverOf.get(index))
      return group?.splitZoom == null
        ? Math.max(zoom, PHOTO_ZOOM)
        : Math.min(PHOTO_MAP_MAX_ZOOM, group.splitZoom + 1)
    },
  }
}

const ESRI_TILE_PX = 256

/** The tiles around a place, with their distance in pixels from it. Enough for a still map without a map engine. */
export function mapTiles([lng, lat]: Point, z: number, reach: {x: number; y: number}) {
  const count = 2 ** z
  const column = (lng / 360 + 0.5) * count
  const row = mercatorY(lat) * count
  const range = (at: number, pixels: number) => {
    const first = Math.floor(at - pixels / ESRI_TILE_PX)
    return Array.from({length: Math.floor(at + pixels / ESRI_TILE_PX) - first + 1}, (_, i) => first + i)
  }
  return range(row, reach.y).filter((y) => y >= 0 && y < count).flatMap((y) =>
    range(column, reach.x).map((x) => ({
      key: `${z}/${x}/${y}`,
      z,
      x: (x + count) % count,
      y,
      left: Math.round((x - column) * ESRI_TILE_PX),
      top: Math.round((y - row) * ESRI_TILE_PX),
    })))
}
