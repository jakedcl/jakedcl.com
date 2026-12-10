import { describe, expect, it } from 'vitest'

import { homeContactLinks, type Link } from './content'

describe('homeContactLinks', () => {
  const sample: Link[] = [
    { label: 'GitHub', href: 'https://github.com/jakedcl' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jakedcl' },
    { label: 'Email', href: 'mailto:jake@example.com' },
    { label: '347-733-1501', href: 'tel:+13477331501' },
  ]

  it('returns phone, email, and GitHub profile in that order', () => {
    expect(homeContactLinks(sample).map((l) => l.href)).toEqual([
      'tel:+13477331501',
      'mailto:jake@example.com',
      'https://github.com/jakedcl',
    ])
  })

  it('skips missing kinds', () => {
    expect(homeContactLinks([{ label: 'Email', href: 'mailto:a@b.co' }])).toHaveLength(1)
  })

  it('ignores non-profile GitHub URLs', () => {
    const links = [{ label: 'Repo', href: 'https://github.com/jakedcl/jakedcl.com' }]
    expect(homeContactLinks(links)).toHaveLength(0)
  })
})