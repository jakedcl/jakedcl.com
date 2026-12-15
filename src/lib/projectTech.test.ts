import {describe, expect, it} from 'vitest'

import {type ProjectTechItem, resolveProjectTech, stripTrailingBuiltWithDetails} from './projectTech'

const catalog: ProjectTechItem[] = [
  {_key: 'k1', name: 'Next.js', iconSlug: 'nextdotjs'},
  {_key: 'k2', name: 'TypeScript', iconSlug: 'typescript'},
]

describe('stripTrailingBuiltWithDetails', () => {
  it('removes a trailing Built with heading and tech paragraph', () => {
    const blocks = [
      {_type: 'block', style: 'normal', children: [{_type: 'span', text: 'Body.'}]},
      {_type: 'block', style: 'h3', children: [{_type: 'span', text: 'Built with'}]},
      {_type: 'block', style: 'normal', children: [{_type: 'span', text: 'Next.js and React.'}]},
    ]
    const result = stripTrailingBuiltWithDetails(blocks as never)
    expect(result).toHaveLength(1)
  })

  it('leaves write-ups that end without a Built with section', () => {
    const blocks = [
      {_type: 'block', style: 'normal', children: [{_type: 'span', text: 'Neon Postgres and R2.'}]},
    ]
    expect(stripTrailingBuiltWithDetails(blocks as never)).toHaveLength(1)
  })
})

describe('resolveProjectTech', () => {
  it('prefers tech stack keys from the Stack list', () => {
    const items = resolveProjectTech(['k2', 'k1'], ['Legacy'], catalog)
    expect(items.map((i) => i.name)).toEqual(['TypeScript', 'Next.js'])
  })

  it('falls back to legacy strings and keeps unknown names', () => {
    const items = resolveProjectTech([], ['TypeScript', 'Custom API'], catalog)
    expect(items[0].iconSlug).toBe('typescript')
    expect(items[1]).toEqual({name: 'Custom API', iconSlug: ''})
  })
})