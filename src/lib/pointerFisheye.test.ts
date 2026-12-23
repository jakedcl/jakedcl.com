import { describe, expect, it } from 'vitest'

import { shouldSkipSvgFisheyeFilter } from './pointerFisheye'

describe('shouldSkipSvgFisheyeFilter', () => {
  it('skips the SVG displacement filter on Safari and WebKit browsers', () => {
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
      ),
    ).toBe(true)
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
      ),
    ).toBe(true)
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
      ),
    ).toBe(true)
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)',
      ),
    ).toBe(true)
  })

  it('keeps the SVG displacement filter on Chromium and Firefox', () => {
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      ),
    ).toBe(false)
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
      ),
    ).toBe(false)
    expect(
      shouldSkipSvgFisheyeFilter(
        'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
      ),
    ).toBe(false)
  })
})
