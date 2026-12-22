import {describe, expect, it} from 'vitest'

import {PHOTO_MAX_DIMENSION, scaleToMaxDimension} from './photoCompression'
import {isPhotoUploadFile, shouldIgnorePhotoUploadPath} from './photoFileCollect'
import {formatBytes, formatCompressionSummary} from './formatBytes'
import {runPool} from './runPool'

describe('scaleToMaxDimension', () => {
  it('keeps small images unchanged', () => {
    expect(scaleToMaxDimension(1200, 800, PHOTO_MAX_DIMENSION)).toEqual({width: 1200, height: 800})
  })

  it('scales down the longest edge', () => {
    expect(scaleToMaxDimension(4000, 3000, 2000)).toEqual({width: 2000, height: 1500})
    expect(scaleToMaxDimension(1500, 3200, 2000)).toEqual({width: 938, height: 2000})
  })
})

describe('photo file collect', () => {
  it('accepts common photo types', () => {
    expect(isPhotoUploadFile({name: 'a.heic', type: ''})).toBe(true)
    expect(isPhotoUploadFile({name: 'a.txt', type: 'text/plain'})).toBe(false)
  })

  it('ignores junk paths from folders', () => {
    expect(shouldIgnorePhotoUploadPath('.DS_Store')).toBe(true)
    expect(shouldIgnorePhotoUploadPath('album/IMG_0001.jpg')).toBe(false)
  })
})

describe('formatBytes', () => {
  it('formats human-readable sizes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB')
  })

  it('summarizes compression savings', () => {
    const summary = formatCompressionSummary(500 * 1024 * 1024, 41 * 1024 * 1024)
    expect(summary).toContain('500 MB')
    expect(summary).toContain('41.0 MB')
    expect(summary).toMatch(/saved \d+%/)
  })
})

describe('runPool', () => {
  it('limits concurrency', async () => {
    const order: number[] = []
    let active = 0
    let maxActive = 0
  await runPool([1, 2, 3, 4, 5], 2, async (item) => {
      active += 1
      maxActive = Math.max(maxActive, active)
      order.push(item)
      await new Promise((resolve) => setTimeout(resolve, 5))
      active -= 1
    })
    expect(order).toHaveLength(5)
    expect(maxActive).toBeLessThanOrEqual(2)
  })
})