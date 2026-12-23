'use client'

import 'leaflet/dist/leaflet.css'

import {divIcon, featureGroup, latLngBounds, map as leafletMap, marker, type FeatureGroup, type LeafletKeyboardEvent, type Map as LeafletMap, type Marker} from 'leaflet'
import {useCallback, useEffect, useRef, useState} from 'react'
import Supercluster from 'supercluster'

import type {GalleryPhoto} from '@/lib/content'
import {PHOTO_MAP_LABELS as labels} from '@/lib/labels'
import {
  addPhotoMapSatelliteBasemap,
  ESRI_ATTRIBUTION_URL,
  PHOTO_MAP_MAX_ZOOM,
} from '@/lib/photoMapBasemap'
import {
  attachPhotoMapHeatmap,
  loadPhotoMapHeatmapData,
  type PhotoMapHeatmapHandle,
} from '@/lib/photoMapHeatmap'
import type {PhotoLocation} from '@/lib/photoLocation'
import {
  PHOTO_LOCATION_FALLBACK,
  reverseGeocodePlaceLabel,
  roundCoordinateKey,
} from '@/lib/reverseGeocode'
import {sanityCdnImageSrc} from '@/lib/safeWeb'
import PhotoClusterStrip from './PhotoClusterStrip'
import styles from './PhotosGallery.module.css'
import useReducedMotion from './useReducedMotion'

/** 2× retina square thumb for 62px map pins */
const MAP_PIN_THUMB_PX = 160
/** The heatmap does not wait longer than this for slow pin photos. */
const HEATMAP_WAIT_MS = 2000

/** Where the map opens, by map width: the last entry that fits. North America on wide maps, the central and eastern US on phones. */
const DEFAULT_VIEWS: {minWidth: number; center: [number, number]; zoom: number}[] = [
  {minWidth: 0, center: [40.5, -85.5], zoom: 4}, // Farther east, so New York stays on small phones.
  {minWidth: 430, center: [40.5, -89.3], zoom: 4},
  {minWidth: 700, center: [43.5, -97.7], zoom: 4},
  {minWidth: 2200, center: [43.5, -97.7], zoom: 5},
]

/** The photos of a clicked cluster, and where its pin was. */
type Group = {id: number; indexes: number[]; at: [number, number]; pin: HTMLElement | null}

type MappedPhoto = {
  photo: GalleryPhoto
  index: number
  location: PhotoLocation
}

function mapPoint(location: PhotoLocation): [number, number] {
  return [Math.max(-85.05112878, Math.min(85.05112878, location.lat)), location.lng]
}

// Keep nearby places on either side of the date line together when fitting the map.
function photoBounds(photos: MappedPhoto[]) {
  const points = photos.map(({location}) => mapPoint(location))
  const longitudes = points.map(([, lng]) => lng).sort((a, b) => a - b)
  let start = longitudes[0]
  let widestGap = start + 360 - longitudes[longitudes.length - 1]
  for (let i = 1; i < longitudes.length; i++) {
    const gap = longitudes[i] - longitudes[i - 1]
    if (gap > widestGap) {
      widestGap = gap
      start = longitudes[i]
    }
  }
  return latLngBounds(points.map(([lat, lng]) => [lat, lng < start ? lng + 360 : lng]))
}

function photoMarker(photo: GalleryPhoto, count: number) {
  const thumbnail = document.createElement('span')
  thumbnail.className = styles.markerFace
  if (photo.color) thumbnail.style.backgroundColor = photo.color
  const image = document.createElement('img')
  image.fetchPriority = 'high'
  image.src = sanityCdnImageSrc(photo.url, MAP_PIN_THUMB_PX, 75, {
    height: MAP_PIN_THUMB_PX,
    fit: 'crop',
  })
  image.alt = ''
  thumbnail.append(image)

  if (count > 1) {
    const badge = document.createElement('span')
    badge.className = styles.markerCount
    badge.textContent = String(count)
    thumbnail.append(badge)
  }

  return divIcon({
    className: styles.marker,
    html: thumbnail,
    iconSize: [62, 62],
    iconAnchor: [31, 65],
  })
}

/** Leaflet gives a pin the button role but only reacts to clicks, so Enter and Space are added here. */
function onPinPress(pin: Marker, press: () => void) {
  pin.on('click', press)
  pin.on('keydown', (event) => {
    const {originalEvent} = event as LeafletKeyboardEvent
    if (originalEvent.key !== 'Enter' && originalEvent.key !== ' ') return
    originalEvent.preventDefault()
    press()
  })
}

export function PhotoMiniMap({location, onOpen}: {location: PhotoLocation; onOpen: () => void}) {
  const canvas = useRef<HTMLDivElement>(null)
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

  useEffect(() => {
    if (!canvas.current) return
    const point = mapPoint({lat, lng})
    const map = leafletMap(canvas.current, {
      attributionControl: false,
      zoomControl: false,
      dragging: false,
      keyboard: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      touchZoom: false,
    }).setView(point, 13)

    addPhotoMapSatelliteBasemap(map, {labels: false})
    marker(point, {
      icon: divIcon({className: styles.miniPin, iconSize: [14, 14]}),
      interactive: false,
      keyboard: false,
    }).addTo(map)

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(canvas.current)

    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [lat, lng])

  return (
    <div className={styles.radar}>
      <div ref={canvas} className={`${styles.radarCanvas} ${styles.radarCanvasSatellite}`} aria-hidden="true" />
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

export function PhotoMap({
  photos,
  focus,
  onOpen,
}: {
  photos: GalleryPhoto[]
  focus: PhotoLocation | null
  onOpen: (index: number) => void
}) {
  const canvas = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markersRef = useRef<FeatureGroup | null>(null)
  const nextGroupId = useRef(0)
  const [group, setGroup] = useState<Group | null>(null)
  const reducedMotion = useReducedMotion()
  const [tilesState, setTilesState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [photosOn, setPhotosOn] = useState(true)
  const [heatmapOn, setHeatmapOn] = useState(true)
  const heatmapOnRef = useRef(heatmapOn)
  const heatmapRef = useRef<PhotoMapHeatmapHandle | null>(null)

  useEffect(() => {
    heatmapOnRef.current = heatmapOn
  }, [heatmapOn])

  // Bring the whole cluster into the part of the map that the strip leaves free.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !group) return
    const bounds = latLngBounds(group.indexes.flatMap((index) => {
      const {location} = photos[index]
      if (!location) return []
      const [lat, lng] = mapPoint(location)
      return [[lat, lng + 360 * Math.round((group.at[1] - lng) / 360)] as [number, number]]
    }))
    const {y: height} = map.getSize()
    const stripTop = strip.current?.offsetTop ?? height
    map.fitBounds(bounds, {
      paddingTopLeft: [48, Math.min(120, height * 0.15)],
      paddingBottomRight: [48, height - stripTop + 32],
      maxZoom: Math.max(map.getZoom(), 15),
      animate: !reducedMotion,
    })
  }, [group, photos, reducedMotion])

  const closeGroup = useCallback(() => {
    setGroup(null)
    const map = mapRef.current
    if (!map || !group) return
    if (group.pin?.isConnected) return group.pin.focus()
    // Moving the map draws new pins, so go to the one nearest to where the cluster was.
    const pins = (markersRef.current?.getLayers() ?? []) as Marker[]
    const nearest = pins.sort((a, b) => map.distance(a.getLatLng(), group.at) - map.distance(b.getLatLng(), group.at))[0]
    ;(nearest?.getElement() ?? map.getContainer()).focus()
  }, [group])

  useEffect(() => {
    heatmapRef.current?.setEnabled(heatmapOn)
  }, [heatmapOn])

  useEffect(() => {
    if (!canvas.current) return
    const located = photos.flatMap((photo, index) =>
      photo.location ? [{photo, index, location: photo.location}] : [],
    )
    if (located.length === 0) return

    const map = leafletMap(canvas.current, {
      minZoom: 1,
      maxZoom: PHOTO_MAP_MAX_ZOOM,
      worldCopyJump: true,
    })
    mapRef.current = map
    map.attributionControl.setPrefix(false)

    if (focus) map.setView(mapPoint(focus), 13)
    else {
      const {center, zoom} = DEFAULT_VIEWS.findLast(({minWidth}) => map.getSize().x >= minWidth)!
      map.setView(center, zoom)
      const view = map.getBounds()
      if (!located.some(({location}) => view.contains(mapPoint(location)))) {
        map.fitBounds(photoBounds(located), {padding: [62, 76], maxZoom: 12})
      }
    }

    let tileLoaded = false
    const {imagery: tiles} = addPhotoMapSatelliteBasemap(map)
    tiles.on('tileload', () => {
      tileLoaded = true
      setTilesState('ready')
    })
    tiles.on('load', () => {
      if (!tileLoaded) setTilesState('error')
    })
    const photoLocations = located.map(({location}) => location)
    const clusters = new Supercluster<{photoIndex: number}, Record<never, never>>({
      radius: 72,
      extent: 256,
      maxZoom: PHOTO_MAP_MAX_ZOOM,
    })
    clusters.load(located.map(({index, location}) => {
      const [lat, lng] = mapPoint(location)
      return {
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [lng, lat]},
        properties: {photoIndex: index},
      }
    }))

    const markers = featureGroup().addTo(map)
    markersRef.current = markers
    const renderMarkers = () => {
      const bounds = map.getBounds().pad(0.15)
      const zoom = map.getZoom()
      const center = map.getCenter().lng
      markers.clearLayers()

      for (const entry of clusters.getClusters(
        [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
        zoom,
      )) {
        const [lng, lat] = entry.geometry.coordinates
        const point: [number, number] = [lat, lng + 360 * Math.round((center - lng) / 360)]

        const properties = entry.properties
        if ('cluster' in properties) {
          const {cluster_id: id, point_count: count} = properties
          const [cover] = clusters.getLeaves(id, 1)
          const label = `${count} photos`
          const pin = marker(point, {
            icon: photoMarker(photos[cover.properties.photoIndex], count),
            title: label,
            autoPanOnFocus: false,
          }).addTo(markers)
          pin.getElement()?.setAttribute('aria-label', label)
          onPinPress(pin, () => {
            setGroup({
              id: nextGroupId.current++,
              indexes: clusters.getLeaves(id, count).map(({properties}) => properties.photoIndex).sort((a, b) => a - b),
              at: point,
              pin: pin.getElement() ?? null,
            })
          })
        } else {
          const {photoIndex: index} = properties
          const photo = photos[index]
          const label = photo.alt || photo.caption || `Photo ${index + 1}`
          const pin = marker(point, {
            icon: photoMarker(photo, 1),
            title: label,
            autoPanOnFocus: false,
          }).addTo(markers)
          pin.getElement()?.setAttribute('aria-label', label)
          onPinPress(pin, () => onOpen(index))
        }
      }
    }

    renderMarkers()
    map.on('moveend', renderMarkers)

    let heatmapCancelled = false
    // The heatmap is about 1.8MB of data to read and draw, so the photos on the map go first.
    const pinImages = [...canvas.current.querySelectorAll<HTMLImageElement>('.leaflet-marker-icon img')]
    Promise.race([
      Promise.allSettled(pinImages.map((image) => image.decode())),
      new Promise((resolve) => setTimeout(resolve, HEATMAP_WAIT_MS)),
    ])
      .then(() => loadPhotoMapHeatmapData())
      .then(([cells, tracks]) => {
        if (heatmapCancelled) return
        heatmapRef.current = attachPhotoMapHeatmap(map, cells, tracks, photoLocations)
        heatmapRef.current.setEnabled(heatmapOnRef.current)
      })
      .catch(() => {})

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(canvas.current)

    return () => {
      heatmapCancelled = true
      map.off('moveend', renderMarkers)
      heatmapRef.current?.destroy()
      heatmapRef.current = null
      observer.disconnect()
      mapRef.current = null
      markersRef.current = null
      map.remove()
    }
  }, [photos, focus, onOpen])

  return (
    <div
      className={`${styles.mapPanel} ${photosOn ? '' : styles.photosOff}`}
      onKeyDown={(event) => {
        if (!group || event.key !== 'Escape') return
        event.preventDefault()
        closeGroup()
      }}
    >
      <div role="group" aria-label={labels.layersAriaLabel} className={styles.mapLayers}>
        <label>
          <input
            type="checkbox"
            checked={photosOn}
            onChange={({currentTarget}) => {
              setPhotosOn(currentTarget.checked)
              setGroup(null)
              // Safari does not focus a clicked checkbox, and the focused photo row may have just closed.
              currentTarget.focus()
            }}
          />
          {labels.photosLayerLabel}
        </label>
        <label>
          <input
            type="checkbox"
            checked={heatmapOn}
            onChange={({currentTarget}) => setHeatmapOn(currentTarget.checked)}
          />
          {labels.heatmapLayerLabel}
        </label>
      </div>
      <div ref={canvas} className={`${styles.mapCanvas} ${styles.mapCanvasSatellite}`} role="region" aria-label="Photo locations" />
      {tilesState !== 'ready' && (
        <p className={styles.mapStatus} role="status">
          {tilesState === 'loading' ? 'Loading map…' : 'Map tiles could not load.'}
        </p>
      )}
      {group && (
        <PhotoClusterStrip
          key={group.id}
          ref={strip}
          photos={photos}
          group={group.indexes}
          onOpen={onOpen}
          onClose={closeGroup}
        />
      )}
    </div>
  )
}
