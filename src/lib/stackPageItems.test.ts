import {describe, expect, it} from 'vitest'

import {mergeStackPageItems, resolveUnifiedStackItems} from '@/lib/stackPageItems'

describe('mergeStackPageItems', () => {
  it('concatenates main, around, and AI in order', () => {
    const item = (name: string) => ({_key: name, name, iconSlug: name})
    expect(
      mergeStackPageItems([item('A')], [item('B')], [item('C')]).map((i) => i.name),
    ).toEqual(['A', 'B', 'C'])
  })

  it('dedupes by normalized name and keeps the first occurrence', () => {
    const main = [{_key: '1', name: 'TypeScript', iconSlug: 'typescript'}]
    const around = [{_key: '2', name: 'typescript', iconSlug: 'typescript'}]
    const ai = [{_key: '3', name: 'Cursor', iconSlug: 'cursor'}]
    const merged = mergeStackPageItems(main, around, ai)
    expect(merged).toHaveLength(2)
    expect(merged[0].name).toBe('TypeScript')
    expect(merged[1].name).toBe('Cursor')
  })
})

describe('resolveUnifiedStackItems', () => {
  it('merges legacy sections when any item has main/around/ai', () => {
    const items = [
      {_key: 'm', name: 'React', iconSlug: 'react', section: 'main'},
      {_key: 'a', name: 'Docker', iconSlug: 'docker', section: 'around'},
    ]
    expect(resolveUnifiedStackItems(items).map((i) => i.name)).toEqual(['React', 'Docker'])
  })

  it('uses array order when no legacy section values', () => {
    const items = [
      {_key: '1', name: 'B', iconSlug: 'b'},
      {_key: '2', name: 'A', iconSlug: 'a'},
    ]
    expect(resolveUnifiedStackItems(items).map((i) => i.name)).toEqual(['B', 'A'])
  })

  it('strips role labels from output', () => {
    const items = [{_key: 'm', name: 'TS', iconSlug: 'ts', section: 'main', roleLabel: 'Lang'}]
    expect(resolveUnifiedStackItems(items)[0]).toEqual({_key: 'm', name: 'TS', iconSlug: 'ts'})
  })
})