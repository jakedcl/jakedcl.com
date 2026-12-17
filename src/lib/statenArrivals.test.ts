import {describe, expect, it} from 'vitest'

import {
  formatMinutesAway,
  formatNextAtTime,
  isValidStatenStopId,
  normalizeArrivals,
  parseAllowedStatenDataUrl,
  splitSoonAndLater,
  STATEN_SOON_MINUTES_THRESHOLD,
} from '@/lib/statenArrivals'

describe('statenArrivals', () => {
  it('validates stop ids', () => {
    expect(isValidStatenStopId('200535')).toBe(true)
    expect(isValidStatenStopId('abc')).toBe(false)
    expect(isValidStatenStopId('')).toBe(false)
  })

  it('allows only staten transit origin', () => {
    expect(parseAllowedStatenDataUrl('https://statentransit.dcldev.com')).toBe(
      'https://statentransit.dcldev.com',
    )
    expect(parseAllowedStatenDataUrl('https://evil.example')).toBe(null)
  })

  it('splits soon and quiet-hour arrivals', () => {
    const arrivals = normalizeArrivals({
      arrivals: [
        {routeShortName: 'SIM3C', minutesAway: 2, trackingState: 'live'},
        {routeShortName: 'SIM34', minutesAway: 941, trackingState: 'scheduled'},
      ],
    })
    const {soon, nextLater} = splitSoonAndLater(arrivals)
    expect(soon).toHaveLength(1)
    expect(soon[0].routeShortName).toBe('SIM3C')
    expect(nextLater?.routeShortName).toBe('SIM34')
    expect(STATEN_SOON_MINUTES_THRESHOLD).toBe(90)
  })

  it('formats minutes copy', () => {
    expect(formatMinutesAway(0)).toBe('Due')
    expect(formatMinutesAway(1)).toBe('1 min')
    expect(formatMinutesAway(4)).toBe('4 min')
  })

  it('formats next at time from iso', () => {
    const label = formatNextAtTime('2026-12-18T09:58:00.000Z')
    expect(label).toBeTruthy()
  })
})