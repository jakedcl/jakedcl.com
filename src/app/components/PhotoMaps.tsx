'use client'

import 'leaflet/dist/leaflet.css'

import {divIcon, featureGroup, latLngBounds, map as leafletMap, marker} from 'leaflet'
import {useEffect, useRef, useState} from 'react'
import Supercluster from 'supercluster'

import type {GalleryPhoto} from '@/lib/content'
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
import SanityImage from './SanityImage'
import styles from './PhotosGallery.module.css'

/** 2× retina square thumb for 62px map pins */
const MAP_PIN_THUMB_PX = 160
/** The heatmap does not wait longer than this for slow pin photos. */
const HEATMAP_WAIT_MS = 2000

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
  const groupHeading = useRef<HTMLHeadingElement>(null)
  const groupOpener = useRef<HTMLElement | null>(null)
  const [group, setGroup] = useState<number[]>([])
  const [tilesState, setTilesState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [heatmapOn, setHeatmapOn] = useState(true)
  const heatmapOnRef = useRef(heatmapOn)
  const heatmapRef = useRef<PhotoMapHeatmapHandle | null>(null)

  useEffect(() => {
    heatmapOnRef.current = heatmapOn
  }, [heatmapOn])

  useEffect(() => {
    if (group.length > 0) groupHeading.current?.focus()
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
    map.attributionControl.setPrefix(false)

    if (focus) map.setView(mapPoint(focus), 13)
    else map.fitBounds(photoBounds(located), {padding: [62, 76], maxZoom: 12})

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
          pin.on('click', () => {
            const nextZoom = clusters.getClusterExpansionZoom(id)
            if (nextZoom <= PHOTO_MAP_MAX_ZOOM) {
              map.setView(point, nextZoom)
              return
            }
            groupOpener.current = pin.getElement() ?? null
            setGroup(clusters.getLeaves(id, count).map(({properties}) => properties.photoIndex))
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
          pin.on('click', () => onOpen(index))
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
      heatmapRef.current?.destroy()
      heatmapRef.current = null
      observer.disconnect()
      map.remove()
    }
  }, [photos, focus, onOpen])

  return (
    <div className={styles.mapPanel}>
      <div className={styles.mapCornerControls}>
        <button
          type="button"
          className={`${styles.viewButton} ${styles.heatmapToggle} ${heatmapOn ? styles.heatmapToggleOn : ''}`}
          aria-pressed={heatmapOn}
          onClick={() => setHeatmapOn((on) => !on)}
        >
          Heatmap
        </button>
      </div>
      <div ref={canvas} className={`${styles.mapCanvas} ${styles.mapCanvasSatellite}`} role="region" aria-label="Photo locations" />
      {tilesState !== 'ready' && (
        <p className={styles.mapStatus} role="status">
          {tilesState === 'loading' ? 'Loading map…' : 'Map tiles could not load.'}
        </p>
      )}
      {group.length > 0 && (
        <section className={styles.clusterTray} aria-labelledby="photo-cluster-heading">
          <div className={styles.clusterHeader}>
            <h2 id="photo-cluster-heading" ref={groupHeading} tabIndex={-1}>{group.length} photos</h2>
            <button
              type="button"
              className={styles.viewButton}
              onClick={() => {
                setGroup([])
                groupOpener.current?.focus()
              }}
            >
              Close
            </button>
          </div>
          <ul className={styles.clusterGrid}>
            {group.map((index) => {
              const photo = photos[index]
              return (
                <li key={photo.id}>
                  <button type="button" aria-label={photo.alt || photo.caption || `Photo ${index + 1}`} onClick={() => onOpen(index)}>
                    <SanityImage src={photo.url} alt="" width={140} height={140} sizes="5rem" className={styles.tileImage} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
