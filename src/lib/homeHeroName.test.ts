import {describe, expect, it} from 'vitest'

import {HOME_HERO_NAME_FALLBACK, homeHeroName} from '@/lib/content'

describe('homeHeroName', () => {
  it('uses the Sanity name when set', () => {
    expect(homeHeroName('Jake DeCore-Lurker')).toBe('Jake DeCore-Lurker')
  })

  it('falls back when empty', () => {
    expect(homeHeroName('')).toBe(HOME_HERO_NAME_FALLBACK)
    expect(homeHeroName('   ')).toBe(HOME_HERO_NAME_FALLBACK)
  })
})