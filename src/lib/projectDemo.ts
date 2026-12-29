import type {Image} from '@/lib/content'
import {safeHttpUrlAsTyped} from '@/lib/safeWeb'

function trimText(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

export type ProjectDemoKind = 'clip' | 'iframe' | 'liveWidget'
export type ProjectDemoWidget = 'statenArrivals'

export type ProjectDemoLabels = {
  loading: string
  error: string
  empty: string
  embedInteract: string
}

export type ProjectDemo = {
  enabled: boolean
  kind: ProjectDemoKind
  heading: string
  body: string
  ctaLabel: string
  ctaUrl: string
  clipUrl: string
  clipMime: string
  poster: Image | null
  embedUrl: string
  embedHeight: number
  embedTitle: string
  embedInteractLabel: string
  widget: ProjectDemoWidget
  dataUrl: string
  stopId: string
  caption: string
  fallbackImage: Image | null
  labels: ProjectDemoLabels
}

const ARRIVALS_LABELS: ProjectDemoLabels = {
  loading: 'Loading arrivals…',
  error: 'Could not load arrivals.',
  empty: 'No buses arriving soon.',
  embedInteract: 'Tap to interact',
}

const DEFAULT_LABELS: ProjectDemoLabels = {
  loading: 'Loading demo…',
  error: 'Could not load demo.',
  empty: 'Nothing to show right now.',
  embedInteract: 'Tap to interact',
}

type RawDemoImage =
  | {
      url?: string | null
      alt?: string | null
      caption?: string | null
      width?: number | null
      height?: number | null
    }
  | null
  | undefined

function demoImageFrom(raw: RawDemoImage): Image | null {
  const url = safeHttpUrlAsTyped(raw?.url)
  if (!url) return null
  return {
    url,
    alt: trimText(raw?.alt),
    caption: trimText(raw?.caption),
    width: typeof raw?.width === 'number' ? raw.width : undefined,
    height: typeof raw?.height === 'number' ? raw.height : undefined,
  }
}

type RawProjectDemo = {
  enabled?: boolean | null
  kind?: string | null
  heading?: string | null
  body?: string | null
  ctaLabel?: string | null
  ctaUrl?: string | null
  clipUrl?: string | null
  clipMime?: string | null
  poster?: RawDemoImage
  embedUrl?: string | null
  embedHeight?: number | null
  embedTitle?: string | null
  widget?: string | null
  dataUrl?: string | null
  stopId?: string | null
  caption?: string | null
  fallbackImage?: RawDemoImage
} | null

function kindFrom(value: string): ProjectDemoKind | null {
  if (value === 'clip' || value === 'iframe' || value === 'liveWidget') return value
  return null
}

function widgetFrom(value: string): ProjectDemoWidget | null {
  if (value === 'statenArrivals') return value
  return null
}

export function projectDemoFrom(raw: RawProjectDemo): ProjectDemo | null {
  if (!raw || raw.enabled !== true) return null
  const kind = kindFrom(trimText(raw.kind))
  if (!kind) return null

  const labels = kind === 'liveWidget' ? ARRIVALS_LABELS : DEFAULT_LABELS

  const embedHeightRaw = raw.embedHeight
  const embedHeight =
    typeof embedHeightRaw === 'number' && Number.isFinite(embedHeightRaw) && embedHeightRaw > 0
      ? Math.round(embedHeightRaw)
      : 480

  return {
    enabled: true,
    kind,
    heading: trimText(raw.heading),
    body: trimText(raw.body),
    ctaLabel: trimText(raw.ctaLabel),
    ctaUrl: safeHttpUrlAsTyped(raw.ctaUrl),
    clipUrl: safeHttpUrlAsTyped(raw.clipUrl),
    clipMime: trimText(raw.clipMime),
    poster: demoImageFrom(raw.poster),
    embedUrl: safeHttpUrlAsTyped(raw.embedUrl),
    embedHeight,
    embedTitle: trimText(raw.embedTitle),
    embedInteractLabel: labels.embedInteract,
    widget: widgetFrom(trimText(raw.widget)) ?? 'statenArrivals',
    dataUrl: safeHttpUrlAsTyped(raw.dataUrl),
    stopId: trimText(raw.stopId),
    caption: trimText(raw.caption),
    fallbackImage: demoImageFrom(raw.fallbackImage),
    labels,
  }
}

/** Work-page demo policy (Studio may still have demo enabled). */
export function projectDemoForWorkPage(slug: string, demo: ProjectDemo | null): ProjectDemo | null {
  if (!demo) return null
  // Bannquet: retired embedded fishing/conditions map iframe; clip-only if re-enabled later.
  if (slug === 'bannquet' && demo.kind === 'iframe') return null
  return demo
}

/** True when the demo has enough configured content to render on the work page. */
export function projectDemoIsRenderable(demo: ProjectDemo): boolean {
  switch (demo.kind) {
    case 'clip':
      return Boolean(demo.clipUrl)
    case 'iframe':
      return Boolean(demo.embedUrl)
    case 'liveWidget':
      return demo.widget === 'statenArrivals' && Boolean(demo.dataUrl && demo.stopId)
    default:
      return false
  }
}