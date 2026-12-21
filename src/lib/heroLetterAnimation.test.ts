import {readFileSync} from 'node:fs'
import {join} from 'node:path'

import {describe, expect, it} from 'vitest'

describe('hero letter typewriter CSS', () => {
  it('reveals each letter at animation start (avoids steps(1, end) float rounding)', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    const block = css.match(/^\.hero-letter\s*\{[\s\S]*?\}/m)?.[0] ?? ''
    expect(block).toContain('animation-timing-function: steps(1, start)')
    expect(block).not.toContain('steps(1, end)')
  })
})