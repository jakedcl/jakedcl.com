import type {ProjectDemo} from '@/lib/projectDemo'
import {STATEN_TRANSIT_ALLOWED_ORIGIN} from '@/lib/statenArrivals'

/**
 * Local-only demo fixtures for manual and Playwright testing when Studio content
 * is not yet published. Enable with DEMO_DEV_FIXTURES=1 when running the dev server.
 */
export function devProjectDemoForSlug(slug: string): ProjectDemo | null {
  if (process.env.DEMO_DEV_FIXTURES !== '1') return null

  if (slug === 'statentransit') {
    return {
      enabled: true,
      kind: 'liveWidget',
      heading: 'Live arrivals',
      body: '',
      ctaLabel: '',
      ctaUrl: '',
      clipUrl: '',
      clipMime: '',
      poster: null,
      embedUrl: '',
      embedHeight: 480,
      embedTitle: '',
      embedInteractLabel: 'Tap to interact',
      widget: 'statenArrivals',
      dataUrl: STATEN_TRANSIT_ALLOWED_ORIGIN,
      stopId: '200535',
      caption: '',
      fallbackImage: null,
      labels: {
        loading: 'Loading arrivals…',
        error: 'Could not load arrivals.',
        empty: 'No buses arriving soon.',
        embedInteract: 'Tap to interact',
      },
    }
  }

  if (slug === 'logiparty') {
    return {
      enabled: true,
      kind: 'iframe',
      heading: 'Try the app',
      body: '',
      ctaLabel: 'Open demo',
      ctaUrl: 'https://try.logiparty.com',
      clipUrl: '',
      clipMime: '',
      poster: null,
      embedUrl: 'https://try.logiparty.com',
      embedHeight: 520,
      embedTitle: 'LogiParty demo',
      embedInteractLabel: 'Tap to interact with the demo',
      widget: 'statenArrivals',
      dataUrl: '',
      stopId: '',
      caption: '',
      fallbackImage: null,
      labels: {
        loading: 'Loading demo…',
        error: 'Could not load demo.',
        empty: 'Nothing to show right now.',
        embedInteract: 'Tap to interact',
      },
    }
  }

  return null
}