import {describe, expect, it} from 'vitest'

import {homeHeroLede} from '@/lib/content'

describe('homeHeroLede', () => {
  it('is the short bio and nothing else', () => {
    expect(homeHeroLede(' Building in New York. ')).toBe('Building in New York.')
  })

  it('is empty when the short bio is empty, so no paragraph renders', () => {
    expect(homeHeroLede('')).toBe('')
    expect(homeHeroLede(' ')).toBe('')
  })
})
