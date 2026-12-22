import {describe, expect, it} from 'vitest'

import {PHOTO_MAX_DIMENSION, scaleToMaxDimension, stripJpegMetadata} from './photoCompression'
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

describe('stripJpegMetadata', () => {
  const segment = (marker: number, text: string) => [0xff, marker, 0, text.length + 2, ...Buffer.from(text, 'latin1')]
  const strip = async (bytes: number[]) => {
    const blob = stripJpegMetadata(new Uint8Array(bytes))
    return blob && [...new Uint8Array(await blob.arrayBuffer())]
  }
  const start = [0xff, 0xd8]
  const end = [0xff, 0xd9]
  const jfif = segment(0xe0, 'JFIF\0')
  const icc = segment(0xe2, 'ICC_PROFILE\0p3')
  const table = segment(0xdb, 'quant')
  // Image data with an escaped 0xFF and a restart marker, then a second (progressive) scan.
  const scans = [...segment(0xda, 'a'), 1, 0xff, 0, 2, 0xff, 0xd0, 3, ...segment(0xc4, 'huff'), ...segment(0xda, 'b'), 4]

  it('drops metadata and extra pictures but keeps the image and color profile', async () => {
    const extra = [...start, ...segment(0xe1, 'Exif\0\0gps'), ...end]
    const input = [
      ...start, ...jfif, ...segment(0xe1, 'Exif\0\0gps'), ...icc, ...segment(0xe2, 'MPF\0'), ...segment(0xed, 'iptc'),
      ...segment(0xfe, 'comment'), ...table, ...scans, ...end, ...extra,
    ]
    expect(await strip(input)).toEqual([...start, ...jfif, ...icc, ...table, ...scans, ...end])
  })

  it('returns null for other formats and cut-off files', async () => {
    expect(await strip([...Buffer.from('RIFF....WEBP')])).toBeNull()
    expect(await strip([...start, ...table, ...scans])).toBeNull()
    expect(await strip([])).toBeNull()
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