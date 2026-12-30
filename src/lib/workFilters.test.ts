import {describe, expect, it} from 'vitest'

import {
  filterWorkProjects,
  parseWorkFilterState,
  projectCountLine,
  workFilterSearch,
} from '@/lib/workFilters'
import type {ProjectRow} from '@/lib/content'

const sample: ProjectRow[] = [
  {
    _id: '1',
    name: 'A',
    slug: 'a',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'tool',
    isClientWork: false,
    traitNote: '',
  },
  {
    _id: '2',
    name: 'B',
    slug: 'b',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'website',
    isClientWork: true,
    traitNote: 'Charity',
  },
  {
    _id: '3',
    name: 'C',
    slug: 'c',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: null,
    isClientWork: false,
    traitNote: '',
  },
]

describe('parseWorkFilterState', () => {
  it('reads trait and client flags', () => {
    expect(parseWorkFilterState(new URLSearchParams('trait=tool&client=1'))).toEqual({
      trait: 'tool',
      clientOnly: true,
    })
  })

  it('ignores invalid trait values', () => {
    expect(parseWorkFilterState(new URLSearchParams('trait=nope')).trait).toBeNull()
  })

  it('treats legacy trait query values as All', () => {
    expect(parseWorkFilterState(new URLSearchParams('trait=business')).trait).toBeNull()
    expect(parseWorkFilterState(new URLSearchParams('trait=maps')).trait).toBeNull()
    expect(parseWorkFilterState(new URLSearchParams('trait=creative')).trait).toBeNull()
  })
})

describe('workFilterSearch', () => {
  it('omits default state', () => {
    expect(workFilterSearch({trait: null, clientOnly: false})).toBe('')
  })

  it('serializes active filters', () => {
    expect(workFilterSearch({trait: 'website', clientOnly: true})).toBe('?trait=website&client=1')
  })
})

describe('filterWorkProjects', () => {
  it('filters by trait', () => {
    expect(filterWorkProjects(sample, {trait: 'tool', clientOnly: false}).map((p) => p.slug)).toEqual(['a'])
  })

  it('filters by client work', () => {
    expect(filterWorkProjects(sample, {trait: null, clientOnly: true}).map((p) => p.slug)).toEqual(['b'])
  })

  it('returns all when inactive', () => {
    expect(filterWorkProjects(sample, {trait: null, clientOnly: false})).toHaveLength(3)
  })
})

describe('projectCountLine', () => {
  it('updates embedded count when filtered', () => {
    expect(projectCountLine('14 projects', 2, 14)).toBe('2 projects')
  })

  it('singularizes project when one match', () => {
    expect(projectCountLine('14 projects', 1, 14)).toBe('1 project')
    expect(projectCountLine('14 Projects', 1, 14)).toBe('1 Project')
  })

  it('leaves label unchanged when counts match', () => {
    expect(projectCountLine('14 projects', 14, 14)).toBe('14 projects')
  })
})