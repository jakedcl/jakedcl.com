import {readdirSync} from 'node:fs'

import {expect, test} from 'vitest'

import {stackIconData} from './stackIconFile'

test('every icon file is delivered inside the page', () => {
  for (const file of readdirSync('public/stack-icons')) {
    const data = stackIconData(file.replace('.svg', ''))
    expect(data, file).toMatch(/^data:image\/svg\+xml,/)
    expect(decodeURIComponent(data ?? ''), file).toContain('<svg')
  }
})

test('missing icons and odd names give no icon', () => {
  expect(stackIconData('not-an-icon')).toBeNull()
  expect(stackIconData('../../package')).toBeNull()
  expect(stackIconData('')).toBeNull()
})
