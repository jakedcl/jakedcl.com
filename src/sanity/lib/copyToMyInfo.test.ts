import {describe, expect, it, vi} from 'vitest'
import type {SanityClient} from 'sanity'

import {copyToMyInfo} from './copyToMyInfo'

function fakeClient(docs: Array<Record<string, unknown>>) {
  const created: unknown[] = []
  const patched: Record<string, unknown> = {}
  const commit = vi.fn(async () => undefined)
  const transaction = {
    create(doc: unknown) {
      created.push(doc)
      return transaction
    },
    patch(id: string, build: (patch: {setIfMissing: (value: unknown) => unknown}) => unknown) {
      patched[id] = build({setIfMissing: (value) => value})
      return transaction
    },
    commit,
  }
  const client = {withConfig: () => client, fetch: async () => docs, transaction: () => transaction}
  return {client: client as unknown as SanityClient, created, patched, commit}
}

const old = [
  {_id: 'siteGlobals', name: 'Jake', tagline: 'Developer', overviewNavLabel: 'Overview'},
  {_id: 'projectsPage', pageName: 'Work'},
]

describe('copyToMyInfo', () => {
  it('creates My info and fills the menu names, also in an open draft', async () => {
    const {client, created, patched, commit} = fakeClient([...old, {_id: 'drafts.siteGlobals'}])
    expect(await copyToMyInfo(client)).toBe(true)
    expect(created).toEqual([{_id: 'myInfo', _type: 'myInfo', name: 'Jake', title: 'Developer'}])
    const menu = {menu: {overview: 'Overview', work: 'Work'}}
    expect(patched).toEqual({siteGlobals: menu, 'drafts.siteGlobals': menu})
    expect(commit).toHaveBeenCalledOnce()
  })

  it('does nothing when My info exists', async () => {
    const {client, commit} = fakeClient([...old, {_id: 'myInfo'}])
    expect(await copyToMyInfo(client)).toBe(false)
    expect(commit).not.toHaveBeenCalled()
  })

  it('stops when the old text cannot be read', async () => {
    const {client, commit} = fakeClient([])
    await expect(copyToMyInfo(client)).rejects.toThrow()
    expect(commit).not.toHaveBeenCalled()
  })
})
