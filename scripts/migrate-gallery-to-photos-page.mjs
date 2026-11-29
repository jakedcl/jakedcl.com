#!/usr/bin/env node
/**
 * One-off: copy galleryPhotos from the archived settings doc into photosPage.
 * Excludes csi_id1.JPG. Does not set pageName — fill that in Studio when ready to publish.
 *
 * Usage (dry run, default):
 *   SANITY_API_TOKEN=<write token> node scripts/migrate-gallery-to-photos-page.mjs
 *
 * Write to dataset (Jake runs after PR approval):
 *   SANITY_API_TOKEN=<write token> CONFIRM_WRITE=1 node scripts/migrate-gallery-to-photos-page.mjs
 *
 * Delete this file after the migration has run on production.
 */

import { createClient } from '@sanity/client'

const SETTINGS_ID = '9dae2a8c-ff4f-4d8c-8cf6-411f02301eaf'
const PHOTOS_PAGE_ID = 'photosPage'
const EXCLUDED_FILENAME = 'csi_id1.jpg'

const projectId = process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'we7xgg1a'
const dataset = process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const token = process.env.SANITY_API_TOKEN
const confirmWrite = process.env.CONFIRM_WRITE === '1'

if (!token) {
  console.error('Missing SANITY_API_TOKEN (needs create/update on the dataset).')
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2025-09-08',
  token,
  useCdn: false,
})

const query = `*[_id == $id][0]{
  galleryPhotos[]{
    _key,
    _type,
    asset,
    hotspot,
    crop,
    alt,
    caption,
    "originalFilename": asset->originalFilename
  }
}`

const source = await client.fetch(query, { id: SETTINGS_ID })

if (!source?.galleryPhotos?.length) {
  console.error('No galleryPhotos on settings doc:', SETTINGS_ID)
  process.exit(1)
}

const photos = source.galleryPhotos.filter((item) => {
  const name = (item.originalFilename || '').trim().toLowerCase()
  if (name === EXCLUDED_FILENAME) {
    console.log('Skipping excluded asset:', item.originalFilename)
    return false
  }
  if (!item.asset?._ref) {
    console.warn('Skipping entry without asset ref:', item._key)
    return false
  }
  return true
})

const payload = {
  _id: PHOTOS_PAGE_ID,
  _type: 'photosPage',
  photos: photos.map((item) => {
    const { originalFilename, ...rest } = item
    void originalFilename
    return rest
  }),
}

console.log(`Prepared ${payload.photos.length} photos for ${PHOTOS_PAGE_ID} (${dataset}).`)

if (!confirmWrite) {
  console.log('Dry run only. Set CONFIRM_WRITE=1 to create or replace the photosPage document.')
  process.exit(0)
}

const existing = await client.fetch(`*[_id == $id][0]._id`, { id: PHOTOS_PAGE_ID })

if (existing) {
  await client.patch(PHOTOS_PAGE_ID).set({ photos: payload.photos }).commit()
  console.log('Updated photos on existing photosPage document.')
} else {
  await client.createOrReplace(payload)
  console.log('Created photosPage document with migrated photos.')
}

console.log('Done. Set Page name in Studio > Photos when ready to show /photos in the menu.')