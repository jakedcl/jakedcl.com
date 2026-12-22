import {describe, expect, it} from 'vitest'

import {homeHeroLede} from '@/lib/content'

describe('homeHeroLede', () => {
  it('joins what I do and the short bio with a sentence break', () => {
    expect(homeHeroLede('Full stack developer', 'Building in New York.')).toBe(
      'Full stack developer. Building in New York.',
    )
  })

  it('returns only the part that is filled in', () => {
    expect(homeHeroLede('', 'Maps and agents')).toBe('Maps and agents')
    expect(homeHeroLede('Developer', ' ')).toBe('Developer')
  })

  it('does not double a period', () => {
    expect(homeHeroLede('Hello.', 'World.')).toBe('Hello. World.')
  })
})
