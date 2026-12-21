import {describe, expect, it} from 'vitest'

import {homeHeroLede} from '@/lib/content'

describe('homeHeroLede', () => {
  it('joins tagline, headline, and intro with sentence breaks', () => {
    expect(
      homeHeroLede({
        tagline: 'Full Stack Developer · NYC',
        headline: 'Software, maps, UX, agents',
        intro: 'Full-stack developer building in New York.',
      }),
    ).toBe(
      'Full Stack Developer · NYC. Software, maps, UX, agents. Full-stack developer building in New York.',
    )
  })

  it('returns only present parts', () => {
    expect(homeHeroLede({tagline: '', headline: 'Maps and agents', intro: ''})).toBe('Maps and agents')
  })

  it('does not double a period between headline and intro', () => {
    expect(
      homeHeroLede({
        tagline: '',
        headline: 'Hello.',
        intro: 'World.',
      }),
    ).toBe('Hello. World.')
  })
})