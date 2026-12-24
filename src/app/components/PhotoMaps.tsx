'use client'

import {Map as MapLibreMap, setWorkerUrl} from 'maplibre-gl'
import {useCallback, useEffect, useRef, useState} from 'react'

import type {GalleryPhoto} from '@/lib/content'
import {PHOTO_MAP_LABELS as labels} from '@/lib/labels'
import type {PhotoLocation} from '@/lib/photoLocation'
import {ESRI_ATTRIBUTION_URL, ESRI_IMAGERY_URL, esriTile} from '@/lib/photoMapBasemap'
import {addPhotoMapHeatmap, setPhotoMapHeatmap} from '@/lib/photoMapHeatmap'
import {createPhotoPins, type PhotoPins} from '@/lib/photoMapPins'
import {attachIdleSpin, isSpin} from '@/lib/photoMapSpin'
import {IMAGERY, PHOTO_MAP_STYLE, PLACE_NAMES} from '@/lib/photoMapStyle'
import {
  cameraFor,
  facingTest,
  globeZoom,
  GROUP_ZOOM,
  groupPhotos,
  longitudeNear,
  mapPoint,
  mapTiles,
  openingCamera,
  PHOTO_MAP_MAX_ZOOM,
  PLACE_ZOOM,
  unitVector,
  zoomAtLatitude,
  type Camera,
  type PhotoGroup,
  type PhotoGroups,
} from '@/lib/photoMapView'
import {
  PHOTO_LOCATION_FALLBACK,
  reverseGeocodePlaceLabel,
  roundCoordinateKey,
} from '@/lib/reverseGeocode'
import PhotoClusterStrip from './PhotoClusterStrip'
import styles from './PhotosGallery.module.css'
import useReducedMotion from './useReducedMotion'

// The worker is a file of this site, not a blob, and MapLibre cannot find it by itself in a bundle.
setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href)

/** The street-level heatmap does not wait longer than this for slow pin photos. */
const HEATMAP_WAIT_MS = 2000
/** While the map moves, pins that come into view are looked up this often. */
const PIN_SYNC_MS = 140
/** The photo row waits this long after a move, so zooming in several steps does not rebuild it at every one. */
const STRIP_WAIT_MS = 200
/** A lost graphics context gets this long to come back. */
const CONTEXT_WAIT_MS = 4000
/** This close to the smallest zoom counts as the whole globe. */
const GLOBE_SLACK = 0.35
/** The small map in the viewer: tile level, and pixels to cover on each side of the photo's place. */
const MINI_MAP_LEVEL = 13
const MINI_MAP_REACH = {x: 120, y: 90}

/** Only for the preload in PhotosGallery. */
export default function Nothing() {
  return null
}

export function PhotoMiniMap({location, onOpen}: {location: PhotoLocation; onOpen: () => void}) {
  const {lat, lng, label: manualLabel} = location
  const manual = manualLabel?.trim() ?? ''
  const coordKey = roundCoordinateKey(lat, lng)
  const [resolved, setResolved] = useState<{key: string; label: string | null} | null>(null)

  useEffect(() => {
    if (manual) return

    let cancelled = false
    void reverseGeocodePlaceLabel(lat, lng).then((place) => {
      if (!cancelled) setResolved({key: coordKey, label: place})
    })

    return () => {
      cancelled = true
    }
  }, [manual, lat, lng, coordKey])

  const geocodedLabel =
    !manual && resolved?.key === coordKey ? resolved.label : null
  const badgeText = manual || geocodedLabel || PHOTO_LOCATION_FALLBACK

  return (
    <div className={styles.radar}>
      <div className={styles.radarCanvas} aria-hidden="true">
        {mapTiles(mapPoint({lat, lng}), MINI_MAP_LEVEL, MINI_MAP_REACH).map(({key, z, x, y, left, top}) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={key} src={esriTile(ESRI_IMAGERY_URL, z, x, y)} alt="" style={{translate: `${left}px ${top}px`}} />
        ))}
        <span className={styles.miniPin} />
      </div>
      <button type="button" className={styles.radarButton} onClick={onOpen}>
        <span>{badgeText}</span>
        <span aria-hidden>↗</span>
      </button>
      <a href={ESRI_ATTRIBUTION_URL} target="_blank" rel="noreferrer" className={styles.radarCredit}>
        © Esri
      </a>
    </div>
  )
}

/** Moves the camera, slower for longer trips. */
function moveTo(map: MapLibreMap, {center, zoom, offset}: Camera, animate: boolean) {
  const here = map.getCenter()
  const target: [number, number] = [longitudeNear(center[0], here.lng), center[1]]
  if (!animate) {
    map.easeTo({center: target, zoom, offset, duration: 0})
    return
  }
  const trip = Math.abs(zoom - map.getZoom())
  map.flyTo({center: target, zoom, offset, duration: Math.min(2600, 900 + trip * 170), curve: 1.3})
}

export function PhotoMap({
  photos,
  focus,
  onOpen,
  photosOn,
  heatmapOn,
  onRequestPhotosOn,
  onUnavailable,
}: {
  photos: GalleryPhoto[]
  focus: PhotoLocation | null
  onOpen: (index: number, visibleIndexes: number[]) => void
  photosOn: boolean
  heatmapOn: boolean
  onRequestPhotosOn: () => void
  /** This browser cannot draw the map, or stopped being able to. */
  onUnavailable: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const pinLayer = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLElement>(null)
  const [visibleIndexes, setVisibleIndexes] = useState<number[]>([])
  const [stripFocusIndex, setStripFocusIndex] = useState<number | null>(null)
  const [tilesState, setTilesState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [heatmapReady, setHeatmapReady] = useState(false)
  const [zoomLimit, setZoomLimit] = useState<'in' | 'out' | null>(null)
  const reducedMotion = useReducedMotion()
  const mapRef = useRef<MapLibreMap | null>(null)
  const groupsRef = useRef<PhotoGroups | null>(null)
  const pinsRef = useRef<PhotoPins | null>(null)
  const zoomTarget = useRef<number | null>(null)
  const latest = useRef({focus, heatmapOn, photosOn, reducedMotion, onOpen, onUnavailable, visibleIndexes})
  const shownFocus = useRef(focus)

  useEffect(() => {
    latest.current = {focus, heatmapOn, photosOn, reducedMotion, onOpen, onUnavailable, visibleIndexes}
  })

  /** Room for the controls above and the photo row below. */
  const framePadding = useCallback((height: number) => ({
    top: Math.min(120, height * 0.15),
    right: 48,
    bottom: height - (strip.current?.offsetTop ?? height) + 32,
    left: 48,
  }), [])

  const zoomBy = (step: number) => {
    const map = mapRef.current
    if (!map) return
    // Quick presses add up instead of starting again from the middle of the last one.
    const from = map.isMoving() ? zoomTarget.current ?? map.getZoom() : map.getZoom()
    zoomTarget.current = Math.max(map.getMinZoom() - 1, Math.min(PHOTO_MAP_MAX_ZOOM, from + step))
    map.easeTo({zoom: zoomTarget.current, duration: reducedMotion ? 0 : 420})
  }

  const openFromStrip = useCallback((index: number) => {
    const {location} = photos[index]
    const map = mapRef.current
    if (!location || !map || stripFocusIndex === index) {
      onOpen(index, visibleIndexes)
      return
    }
    onRequestPhotosOn()
    setStripFocusIndex(index)
    pinsRef.current?.select(index)
    const {clientWidth: width, clientHeight: height} = map.getCanvas()
    const zoom = groupsRef.current?.zoomFor(index, map.getZoom()) ?? map.getZoom()
    moveTo(map, cameraFor([mapPoint(location)], {width, height}, framePadding(height), zoom), !reducedMotion)
  }, [framePadding, onOpen, onRequestPhotosOn, photos, reducedMotion, stripFocusIndex, visibleIndexes])

  const highlight = useCallback((index: number | null) => pinsRef.current?.highlight(index), [])

  useEffect(() => {
    if (mapRef.current) setPhotoMapHeatmap(mapRef.current, heatmapOn)
  }, [heatmapOn])

  // The viewer can ask for another place while the map is open.
  useEffect(() => {
    if (focus === shownFocus.current) return
    shownFocus.current = focus
    if (focus && mapRef.current) {
      moveTo(mapRef.current, {center: mapPoint(focus), zoom: PLACE_ZOOM, offset: [0, 0]}, !latest.current.reducedMotion)
    }
  }, [focus])

  useEffect(() => {
    const container = canvas.current
    const layer = pinLayer.current
    const home = panel.current
    const root = home?.parentElement
    if (!container || !layer || !root) return
    const located = photos.flatMap(({location}, index) => {
      if (!location) return []
      const point = mapPoint(location)
      return [{index, point, vector: unitVector(point)}]
    })
    if (located.length === 0) return

    // Kept, because asking the page after pins change makes the browser lay everything out at once.
    let size = {width: container.clientWidth, height: container.clientHeight}
    const points = located.map(({point}) => point)
    const start = latest.current.focus
      ? {center: mapPoint(latest.current.focus), zoom: PLACE_ZOOM}
      : openingCamera(points, size)
    let map: MapLibreMap
    try {
      map = new MapLibreMap({
        container,
        style: PHOTO_MAP_STYLE,
        center: start.center,
        zoom: start.zoom,
        minZoom: globeZoom(size),
        maxZoom: PHOTO_MAP_MAX_ZOOM,
        maxPitch: 0,
        pixelRatio: Math.min(2, window.devicePixelRatio), // Finer pixels cost a lot and the pictures have no more detail.
        dragRotate: false,
        touchPitch: false,
        boxZoom: false,
        attributionControl: false,
        locale: {'Map.Title': labels.canvasLabel},
      })
    } catch {
      latest.current.onUnavailable()
      return
    }
    map.touchZoomRotate.disableRotation()
    map.keyboard.disableRotation()
    map.getCanvas().setAttribute('role', 'application')
    map.getCanvasContainer().append(layer)
    mapRef.current = map

    const groups = groupPhotos(located)
    groupsRef.current = groups
    const pins = createPhotoPins(map, {
      photos,
      classes: {
        pin: styles.pin,
        pinFace: styles.pinFace,
        pinPhoto: styles.pinPhoto,
        pinCount: styles.pinCount,
        pinLit: styles.pinLit,
        pinSelected: styles.pinSelected,
        pinFar: styles.pinFar,
        pinLoaded: styles.pinLoaded,
      },
      layer,
      size: () => size,
      onPress: openGroup,
      reducedMotion: () => latest.current.reducedMotion,
    })
    pinsRef.current = pins

    const photosInView = () => {
      const {width, height} = size
      const {lng, lat} = map.getCenter()
      const faces = facingTest([lng, lat], map.getZoom(), height)
      return located.flatMap(({index, point, vector}) => {
        if (!faces(vector)) return []
        const {x, y} = map.project([longitudeNear(point[0], lng), point[1]])
        return x >= 0 && y >= 0 && x <= width && y <= height ? [index] : []
      })
    }

    function openGroup({members, point, splitZoom}: PhotoGroup) {
      if (members.length === 1) {
        latest.current.onOpen(members[0], photosInView())
        return
      }
      const {width, height} = size
      const places = members.map((index) => {
        const [lng, lat] = mapPoint(photos[index].location!)
        return [longitudeNear(lng, point[0]), lat] as [number, number]
      })
      const camera = cameraFor(places, {width, height}, framePadding(height), Math.max(map.getZoom(), GROUP_ZOOM))
      // Photos taken close together: go on until the group comes apart.
      if (splitZoom !== null && camera.zoom <= map.getZoom() + 0.1) {
        camera.zoom = Math.min(PHOTO_MAP_MAX_ZOOM, Math.max(map.getZoom(), splitZoom))
      }
      moveTo(map, camera, !latest.current.reducedMotion)
      strip.current?.querySelector('h2')?.focus({preventScroll: true})
    }

    let syncedAt = 0
    const syncPins = () => {
      syncedAt = performance.now()
      pins.sync(groups.at(map.getZoom()))
    }
    let stripTimer = 0
    const updateStrip = () => {
      const inView = photosInView()
      setVisibleIndexes((previous) => previous.length === inView.length
        && previous.every((index, position) => index === inView[position]) ? previous : inView)
    }
    const settle = () => {
      if (!map.style?.projection) return
      syncPins()
      clearTimeout(stripTimer)
      stripTimer = window.setTimeout(updateStrip, STRIP_WAIT_MS)
      const zoom = map.getZoom()
      const smallest = zoomAtLatitude(map.getMinZoom(), map.getCenter().lat)
      setZoomLimit(zoom <= smallest + 0.01 ? 'out' : zoom >= PHOTO_MAP_MAX_ZOOM - 0.01 ? 'in' : null)
    }
    map.on('move', () => {
      if (performance.now() - syncedAt > PIN_SYNC_MS) syncPins()
    })
    map.on('movestart', () => clearTimeout(stripTimer))
    map.on('moveend', (event) => {
      if (!isSpin(event)) settle()
    })
    map.on('render', pins.place)
    map.on('resize', () => {
      // Zero while the page is being left.
      if (!container.clientWidth || !container.clientHeight) return
      size = {width: container.clientWidth, height: container.clientHeight}
      map.setMinZoom(globeZoom(size))
      settle()
    })

    let tileLoaded = false
    map.on('sourcedata', ({sourceId, tile}) => {
      if (tileLoaded || sourceId !== IMAGERY || tile?.state !== 'loaded') return
      tileLoaded = true
      setTilesState('ready')
    })
    map.on('idle', () => {
      if (!tileLoaded) setTilesState('error')
    })
    // A missing tile stays dark; the status covers the case where all of them fail.
    map.on('error', () => {})

    let contextTimer = 0
    map.on('webglcontextlost', () => {
      contextTimer = window.setTimeout(() => latest.current.onUnavailable(), CONTEXT_WAIT_MS)
    })
    map.on('webglcontextrestored', () => clearTimeout(contextTimer))

    let removed = false
    let stopSpin = () => {}
    map.once('style.load', () => {
      settle()
      updateStrip()
      stopSpin = attachIdleSpin(map, root, {
        canSpin: () => !latest.current.reducedMotion
          && map.getZoom() <= zoomAtLatitude(map.getMinZoom(), map.getCenter().lat) + GLOBE_SLACK
          && !panel.current?.querySelector(':focus-visible'),
        onStop: settle,
      })
      const onHeat = ({sourceId}: {sourceId?: string}) => {
        if (sourceId !== 'heat-far' || !map.isSourceLoaded('heat-far')) return
        map.off('sourcedata', onHeat)
        setHeatmapReady(true)
      }
      map.on('sourcedata', onHeat)
      addPhotoMapHeatmap(map, 'far', points, latest.current.heatmapOn, PLACE_NAMES)
      // The photos on the map go before the larger street-level data.
      void Promise.race([
        pins.photosReady(),
        new Promise((resolve) => setTimeout(resolve, HEATMAP_WAIT_MS)),
      ]).then(() => {
        if (removed || !map.style) return
        addPhotoMapHeatmap(map, 'near', points, latest.current.heatmapOn, PLACE_NAMES)
      })
    })

    return () => {
      removed = true
      clearTimeout(contextTimer)
      stopSpin()
      clearTimeout(stripTimer) // Stopping the spin sets it again.
      pins.destroy()
      home.append(layer)
      pinsRef.current = null
      groupsRef.current = null
      mapRef.current = null
      map.remove()
    }
  }, [framePadding, photos])

  return (
    <div
      ref={panel}
      className={`${styles.mapPanel} ${photosOn ? '' : styles.photosOff}`}
      data-heatmap={!heatmapReady ? 'loading' : heatmapOn ? 'on' : 'off'}
    >
      <div ref={canvas} className={styles.mapCanvas} role="region" aria-label="Photo locations" />
      <div ref={pinLayer} className={styles.pins} />
      <div className={styles.mapZoom}>
        <button type="button" aria-label={labels.zoomInLabel} aria-disabled={zoomLimit === 'in'} onClick={() => zoomBy(1)}>
          <span aria-hidden>+</span>
        </button>
        <button type="button" aria-label={labels.zoomOutLabel} aria-disabled={zoomLimit === 'out'} onClick={() => zoomBy(-1)}>
          <span aria-hidden>−</span>
        </button>
      </div>
      {tilesState !== 'ready' && (
        <p className={styles.mapStatus} role="status">
          {tilesState === 'loading' ? 'Loading map…' : 'Map tiles could not load.'}
        </p>
      )}
      {photosOn && visibleIndexes.length > 0 && (
        <PhotoClusterStrip
          ref={strip}
          photos={photos}
          group={visibleIndexes}
          chosen={stripFocusIndex}
          onOpen={openFromStrip}
          onHighlight={highlight}
        />
      )}
      <p className={styles.mapCredit}>
        Tiles © <a href={ESRI_ATTRIBUTION_URL} target="_blank" rel="noreferrer">Esri</a>
      </p>
    </div>
  )
}
