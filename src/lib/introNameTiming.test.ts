import {describe, expect, it} from 'vitest'

import {
  INTRO_START,
  introCaretTimings,
  letterDelays,
} from '@/lib/introNameTiming'

function visibleCaretCountAt(
  timings: ReturnType<typeof introCaretTimings>,
  t: number,
): number {
  return timings.filter(({start, end}) => t >= start && t < end).length
}

describe('introCaretTimings', () => {
  it('hands off Jake → DeCore-Lurker at D (1.47s) with no overlap window', () => {
    const words = 'Jake DeCore-Lurker'.split(/\s+/)
    const delays = letterDelays(words)
    const carets = introCaretTimings(words)

    expect(delays[1][0]).toBeCloseTo(1.47, 2)
    expect(carets[0].end).toBeCloseTo(1.47, 2)
    expect(carets[1].start).toBeCloseTo(1.47, 2)

    for (let ms = 0; ms <= 4200; ms += 25) {
      const t = ms / 1000
      expect(visibleCaretCountAt(carets, t)).toBeLessThanOrEqual(1)
    }

    expect(visibleCaretCountAt(carets, 1.6)).toBe(1)
    expect(visibleCaretCountAt(carets, 1.6)).toBe(
      carets[1].start <= 1.6 && 1.6 < carets[1].end ? 1 : 0,
    )
    expect(1.6).toBeGreaterThanOrEqual(carets[1].start)
    expect(1.6).toBeLessThan(carets[1].end)
    expect(1.6).toBeGreaterThanOrEqual(carets[0].end)
  })

  it('matches JAKE DCL handoff near the second word', () => {
    const words = ['JAKE', 'DCL']
    const delays = letterDelays(words)
    const carets = introCaretTimings(words)

    expect(delays[1][0]).toBeCloseTo(1.47, 2)
    expect(carets[0].end).toBeCloseTo(1.47, 2)
    expect(carets[1].start).toBeCloseTo(1.47, 2)
    expect(carets[0].start).toBeCloseTo(INTRO_START, 2)
  })

  it('supports a single word and three or more words', () => {
    const one = introCaretTimings(['Solo'])
    expect(one).toHaveLength(1)
    expect(one[0].start).toBe(INTRO_START)

    const three = introCaretTimings(['One', 'Two', 'Three'])
    expect(three).toHaveLength(3)
    const delays = letterDelays(['One', 'Two', 'Three'])
    expect(three[0].end).toBe(delays[1][0])
    expect(three[1].end).toBe(delays[2][0])
  })
})