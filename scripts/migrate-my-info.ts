/**
 * One-time copy of the old Studio text into My info and Settings > Menu & site name.
 * Copies word for word, never changes or deletes the old documents, and does nothing
 * when My info already exists.
 *
 *   npx sanity exec scripts/migrate-my-info.ts --with-user-token
 *
 * Afterwards the fallbacks in src/sanity/lib/queries.ts (myInfoOr, menu) can go.
 */
import {getCliClient} from 'sanity/cli'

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

async function run() {
  const client = getCliClient({apiVersion: '2024-01-01'}).withConfig({useCdn: false, perspective: 'published'})
  const ids = ['siteGlobals', 'homePage', 'projectsPage', 'aboutPage', 'photosPage', 'experiencePage'] as const
  if (await client.getDocument('myInfo')) {
    console.log('My info already exists. Nothing copied.')
    return
  }
  const docs = await client.getDocuments([...ids])
  const old = Object.fromEntries(ids.map((id, i) => [id, docs[i]])) as OldDocs
  await client
    .transaction()
    .create(myInfoFrom(old))
    .patch('siteGlobals', (patch) => patch.setIfMissing({menu: menuFrom(old)}))
    .commit()
  console.log('Copied into My info and Menu & site name.')
}

if (!process.env.VITEST) void run()
