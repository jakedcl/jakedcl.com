import {describe, expect, it} from 'vitest'

import {contrastRatio, pickOpt1CtaHoverColors, relativeLuminance} from '@/lib/opt1CtaHoverColors'
import {INK, PAPER, SIGNAL_COLORS} from '@/lib/signalPalette'

describe('opt1CtaHoverColors', () => {
  it('relativeLuminance is higher for paper than ink', () => {
    expect(relativeLuminance(PAPER)).toBeGreaterThan(relativeLuminance(INK))
  })

  it('ink on paper meets AA', () => {
    expect(contrastRatio(INK, PAPER)).toBeGreaterThanOrEqual(4.5)
  })

  it('every random pick meets AA and uses a signal fill', () => {
    for (let seed = 0; seed < 200; seed++) {
      let s = seed
      const rng = () => {
        s = (s * 1103515245 + 12345) & 0x7fffffff
        return s / 0x7fffffff
      }
      const {fill, text} = pickOpt1CtaHoverColors(rng)
      expect(SIGNAL_COLORS).toContain(fill)
      expect(text).not.toBe(fill)
      expect(contrastRatio(text, fill)).toBeGreaterThanOrEqual(4.5)
    }
  })
})