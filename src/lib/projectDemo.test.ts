import {describe, expect, it} from 'vitest'

import {type ProjectDemo, projectDemoForWorkPage} from './projectDemo'

const iframeDemo = {
  enabled: true,
  kind: 'iframe' as const,
  heading: 'Explore the live map',
  body: '',
  ctaLabel: '',
  ctaUrl: '',
  clipUrl: '',
  clipMime: '',
  poster: null,
  embedUrl: 'https://www.bannquet.com/embed',
  embedHeight: 480,
  embedTitle: 'Bannquet map',
  embedInteractLabel: 'Tap',
  widget: 'statenArrivals' as const,
  dataUrl: '',
  stopId: '',
  caption: '',
  fallbackImage: null,
  labels: {loading: '', error: '', empty: '', embedInteract: ''},
} satisfies ProjectDemo

describe('projectDemoForWorkPage', () => {
  it('drops the Bannquet iframe map demo', () => {
    expect(projectDemoForWorkPage('bannquet', iframeDemo)).toBeNull()
  })

  it('keeps demos on other slugs', () => {
    expect(projectDemoForWorkPage('logiparty', iframeDemo)).toBe(iframeDemo)
  })
})