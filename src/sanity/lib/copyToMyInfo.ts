import type {SanityClient} from 'sanity'

/*
 * One-time copy of the old Studio text into My info and Settings > Menu names, word for
 * word. Never changes or deletes the old documents, and does nothing when My info exists.
 * Used by the Studio Hub button and scripts/migrate-my-info.ts. Once it has run, both can
 * go, along with the fallbacks in queries.ts.
 */

type Doc = Record<string, unknown> | null | undefined
export type OldDocs = Record<
  'siteGlobals' | 'homePage' | 'projectsPage' | 'aboutPage' | 'photosPage' | 'experiencePage',
  Doc
>

const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== null && v !== ''))

export function myInfoFrom(old: OldDocs) {
  const {siteGlobals: g, homePage: h, aboutPage: a, experiencePage: e} = old
  return {
    _id: 'myInfo',
    _type: 'myInfo',
    ...defined({
      name: g?.name,
      title: g?.tagline,
      shortBio: [h?.headline, h?.intro].filter(Boolean).join('. '),
      links: g?.footerLinks,
      longBio: a?.body,
      photos: a?.photos,
      roles: e?.roles,
      education: e?.education,
      certifications: e?.certifications,
    }),
  }
}

export function menuFrom({siteGlobals: g, projectsPage, photosPage, aboutPage}: OldDocs) {
  return defined({
    overview: g?.overviewNavLabel,
    work: projectsPage?.pageName,
    photos: g?.photosNavLabel || photosPage?.pageName,
    about: aboutPage?.pageName,
  })
}

/** Returns false when My info already exists. */
export async function copyToMyInfo(client: SanityClient): Promise<boolean> {
  const fresh = client.withConfig({useCdn: false, perspective: 'raw'})
  const ids = ['siteGlobals', 'homePage', 'projectsPage', 'aboutPage', 'photosPage', 'experiencePage'] as const
  const docs = await fresh.fetch<Array<Record<string, unknown> & {_id: string}>>('*[_id in $ids]', {
    ids: [...ids, 'myInfo', 'drafts.myInfo', 'drafts.siteGlobals'],
  })
  const byId = new Map(docs.map((doc) => [doc._id, doc]))
  if (byId.has('myInfo') || byId.has('drafts.myInfo')) return false
  if (!byId.has('siteGlobals')) throw new Error('Could not read the old text.')

  const old = Object.fromEntries(ids.map((id) => [id, byId.get(id)])) as OldDocs
  const menu = menuFrom(old)
  let transaction = fresh
    .transaction()
    .create(myInfoFrom(old))
    .patch('siteGlobals', (patch) => patch.setIfMissing({menu}))
  // Keep an open draft from publishing over the menu names.
  if (byId.has('drafts.siteGlobals')) {
    transaction = transaction.patch('drafts.siteGlobals', (patch) => patch.setIfMissing({menu}))
  }
  await transaction.commit()
  return true
}
