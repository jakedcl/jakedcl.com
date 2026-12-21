import {afterEach, describe, expect, it, vi} from 'vitest'

import {
  clearReverseGeocodeCacheForTests,
  formatPlaceLabel,
  reverseGeocodePlaceLabel,
  roundCoordinateKey,
} from './reverseGeocode'

describe('formatPlaceLabel', () => {
  it('formats US towns with state abbreviation', () => {
    expect(
      formatPlaceLabel({
        locality: 'New Paltz',
        city: 'New Paltz',
        principalSubdivisionCode: 'US-NY',
        countryCode: 'US',
        countryName: 'United States',
      }),
    ).toBe('New Paltz, NY')

    expect(
      formatPlaceLabel({
        city: 'Lake Placid',
        principalSubdivisionCode: 'US-NY',
        countryCode: 'US',
      }),
    ).toBe('Lake Placid, NY')

    expect(
      formatPlaceLabel({
        city: 'Boulder',
        principalSubdivisionCode: 'US-CO',
        countryCode: 'US',
      }),
    ).toBe('Boulder, CO')
  })

  it('prefers NYC borough locality over city', () => {
    expect(
      formatPlaceLabel({
        locality: 'Staten Island',
        city: 'New York',
        principalSubdivisionCode: 'US-NY',
        countryCode: 'US',
      }),
    ).toBe('Staten Island, NY')
  })

  it('avoids duplicated city and state names', () => {
    expect(
      formatPlaceLabel({
        locality: 'New York',
        city: 'New York',
        principalSubdivisionCode: 'US-NY',
        countryCode: 'US',
      }),
    ).toBe('New York, NY')
  })

  it('formats international cities with country', () => {
    expect(
      formatPlaceLabel({
        city: 'Venice',
        countryName: 'Italy',
        countryCode: 'IT',
      }),
    ).toBe('Venice, Italy')

    expect(
      formatPlaceLabel({
        locality: 'Punta Cana',
        countryName: 'Dominican Republic',
        countryCode: 'DO',
      }),
    ).toBe('Punta Cana, Dominican Republic')
  })

  it('returns null when no usable place fields exist', () => {
    expect(formatPlaceLabel({})).toBeNull()
  })
})

describe('reverseGeocodePlaceLabel', () => {
  afterEach(() => {
    clearReverseGeocodeCacheForTests()
    vi.unstubAllGlobals()
  })

  it('rounds cache keys to three decimal places', () => {
    expect(roundCoordinateKey(41.747891, -74.086123)).toBe('41.748,-74.086')
    expect(roundCoordinateKey(41.74781, -74.08619)).toBe(roundCoordinateKey(41.74786, -74.08614))
  })

  it('caches successful lookups and deduplicates concurrent requests', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          locality: 'New Paltz',
          city: 'New Paltz',
          principalSubdivisionCode: 'US-NY',
          countryCode: 'US',
        }),
        {status: 200},
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const [a, b, c] = await Promise.all([
      reverseGeocodePlaceLabel(41.748, -74.086),
      reverseGeocodePlaceLabel(41.74801, -74.08602),
      reverseGeocodePlaceLabel(41.748, -74.086),
    ])

    expect(a).toBe('New Paltz, NY')
    expect(b).toBe('New Paltz, NY')
    expect(c).toBe('New Paltz, NY')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('returns null on failed lookups without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', {status: 500})))

    const label = await reverseGeocodePlaceLabel(0, 0)
    expect(label).toBeNull()

    const cached = await reverseGeocodePlaceLabel(0, 0)
    expect(cached).toBeNull()
  })
})