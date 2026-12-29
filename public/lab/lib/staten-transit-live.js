/**
 * Minimal live map for the Staten Transit lab mockup.
 * Polls same-origin /api/lab/staten-transit-live (proxies statentransit.dcldev.com; no MTA key).
 */
export function initStatenTransitLive(root) {
  if (typeof maplibregl === 'undefined') return () => {}
  const viewport = root.querySelector('.browser-viewport')
  const poster = root.querySelector('.live-poster')
  const hud = root.querySelector('.live-hud')
  const stopsEl = root.querySelector('.live-stops')
  if (!viewport || !poster) return () => {}

  const narrow = window.matchMedia('(max-width: 640px)')
  let map = null
  let markers = []
  let pollTimer = null
  let started = false

  function clearMarkers() {
    for (const m of markers) m.remove()
    markers = []
  }

  function routeColor(route) {
    return route.includes('C') || route.includes('X') ? '#0039A6' : '#00933C'
  }

  function formatMin(m) {
    if (m === null || m === undefined) return '—'
    if (m <= 0) return 'Due'
    return `${m}m`
  }

  function renderStops(stops) {
    if (!stopsEl) return
    stopsEl.innerHTML = stops
      .map((stop) => {
        const lines = (stop.arrivals ?? [])
          .slice(0, 3)
          .map(
            (a) =>
              `<span class="live-stop-line"><b>${a.route}</b> ${formatMin(a.minutesAway)}</span>`,
          )
          .join('')
        return `<div class="live-stop-card"><strong>${stop.name}</strong>${
          stop.distanceLabel ? `<span class="live-stop-dist">${stop.distanceLabel}</span>` : ''
        }<div class="live-stop-lines">${lines || '<span class="live-stop-line muted">No arrivals</span>'}</div></div>`
      })
      .join('')
  }

  async function refresh() {
    const res = await fetch('/api/lab/staten-transit-live', {cache: 'no-store'})
    if (!res.ok) throw new Error('live')
    const data = await res.json()
    if (!map) return data

    clearMarkers()
    for (const v of data.vehicles ?? []) {
      const el = document.createElement('div')
      el.className = 'live-bus'
      el.style.setProperty('--bus-color', routeColor(v.route))
      el.style.transform = `rotate(${v.bearing || 0}deg)`
      el.innerHTML = `<span>${v.route}</span>`
      markers.push(new maplibregl.Marker({element: el}).setLngLat([v.lon, v.lat]).addTo(map))
    }
    for (const s of data.stops ?? []) {
      if (s.lat == null || s.lon == null) continue
      const el = document.createElement('div')
      el.className = 'live-stop-pin'
      el.title = s.name
      markers.push(new maplibregl.Marker({element: el}).setLngLat([s.lon, s.lat]).addTo(map))
    }
    renderStops(data.stops ?? [])
    if (hud) hud.dataset.updated = '1'
    return data
  }

  function startPolling() {
    if (pollTimer) return
    const tick = async () => {
      try {
        await refresh()
      } catch {
        if (stopsEl) stopsEl.textContent = 'Live data unavailable.'
      }
    }
    void tick()
    pollTimer = window.setInterval(tick, 15000)
  }

  async function mountMap() {
    if (started) return
    started = true
    poster.setAttribute('hidden', '')
    viewport.classList.add('browser-viewport--live')

    const mapDiv = document.createElement('div')
    mapDiv.className = 'live-map'
    mapDiv.id = 'staten-live-map'
    viewport.appendChild(mapDiv)
    if (hud) hud.hidden = false
    if (stopsEl) stopsEl.hidden = false

    map = new maplibregl.Map({
      container: mapDiv,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [-74.008112, 40.712076],
      zoom: 14.2,
      attributionControl: false,
      interactive: true,
    })
    map.dragRotate.disable()
    map.touchZoomRotate.disableRotation()

    map.on('load', () => {
      startPolling()
    })
  }

  function arm() {
    if (narrow.matches) {
      poster.addEventListener('click', () => void mountMap(), {once: true})
    } else {
      poster.querySelector('span').textContent = 'Loading live map…'
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            obs.disconnect()
            window.setTimeout(() => void mountMap(), 300)
          }
        },
        {rootMargin: '120px'},
      )
      obs.observe(root)
      poster.addEventListener('click', () => void mountMap(), {once: true})
    }
  }

  arm()

  return () => {
    if (pollTimer) window.clearInterval(pollTimer)
    clearMarkers()
    if (map) map.remove()
  }
}