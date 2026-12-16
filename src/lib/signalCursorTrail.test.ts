import { describe, expect, it } from 'vitest'

import { shouldClearTrailOnZoneEnter } from './signalCursorTrail'

describe('shouldClearTrailOnZoneEnter', () => {
  it('clears when entering the rail from outside (main body or elsewhere)', () => {
    expect(shouldClearTrailOnZoneEnter(false, true)).toBe(true)
  })

  it('does not clear while staying inside the rail', () => {
    expect(shouldClearTrailOnZoneEnter(true, true)).toBe(false)
  })

  it('does not clear while outside the rail', () => {
    expect(shouldClearTrailOnZoneEnter(false, false)).toBe(false)
    expect(shouldClearTrailOnZoneEnter(true, false)).toBe(false)
  })
})