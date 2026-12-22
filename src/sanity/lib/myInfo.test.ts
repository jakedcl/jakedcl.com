import {evaluate, parse} from 'groq-js'
import {describe, expect, it} from 'vitest'

import {menuFrom, myInfoFrom, type OldDocs} from '../../../scripts/migrate-my-info'
import {aboutPageQuery, siteQuery} from './queries'

const block = {_key: 'b', _type: 'block', style: 'normal', children: [{_key: 's', _type: 'span', marks: [], text: 'Long bio.'}], markDefs: []}

const old: OldDocs = {
  siteGlobals: {
    _id: 'siteGlobals',
    bigTitle: 'JAKE DCL',
    name: 'Jake',
    tagline: 'Developer',
    overviewNavLabel: 'Overview',
    footerLinks: [{_key: 'l', label: 'GitHub', href: 'https://github.com/jakedcl'}],
  },
  homePage: {_id: 'homePage', headline: 'Maps', intro: 'Building in New York.'},
  projectsPage: {_id: 'projectsPage', pageName: 'Work'},
  photosPage: {_id: 'photosPage', pageName: 'Photos'},
  aboutPage: {_id: 'aboutPage', pageName: 'About', body: [block]},
  experiencePage: {_id: 'experiencePage', roles: [{_key: 'r', title: 'Dev', organization: 'DCL', period: '2025'}]},
}

const run = async (query: string, dataset: unknown[]) => (await evaluate(parse(query), {dataset})).get()

describe('My info', () => {
  const before = Object.values(old)
  const after = [...before.slice(1), {...old.siteGlobals, menu: menuFrom(old)}, myInfoFrom(old)]

  it('reads the old documents until My info exists', async () => {
    const site = await run(siteQuery, before)
    expect(site.me).toMatchObject({name: 'Jake', title: 'Developer', shortBio: 'Maps. Building in New York.'})
    expect(site.menu).toEqual({overview: 'Overview', work: 'Work', photos: 'Photos', about: 'About'})
  })

  it('gives the site the same text after the copy', async () => {
    expect(await run(siteQuery, after)).toEqual(await run(siteQuery, before))
    const about = (await run(aboutPageQuery, after)) as Record<string, unknown>
    expect(about).toEqual(await run(aboutPageQuery, before))
    expect(about.roles).toHaveLength(1)
  })

  it('leaves a field empty when it is cleared in My info', async () => {
    const cleared = [...before, {_id: 'myInfo', _type: 'myInfo', name: 'Jake'}]
    expect((await run(siteQuery, cleared)).me.shortBio).toBeNull()
  })
})
