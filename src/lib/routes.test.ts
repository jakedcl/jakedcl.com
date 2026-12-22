import {describe, expect, it} from 'vitest'

import {publicPathname} from './routes'

describe('publicPathname', () => {
  it('treats the regenerated homepage path as /', () => {
    expect(publicPathname('/index')).toBe('/')
  })

  it('leaves every other path alone', () => {
    for (const path of ['/', '/work', '/work/index', '/about', '/photos']) {
      expect(publicPathname(path)).toBe(path)
    }
  })
})
