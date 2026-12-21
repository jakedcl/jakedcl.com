export const studioHubQuery = `{
  "hasPhotosDraft": defined(*[_id == "drafts.photosPage"][0]._id),
  "photos": *[_id == "photosPage"][0]{
    "total": count(photos[defined(asset)]),
    "withGps": count(photos[defined(asset) && !coalesce(hideLocation, false) && defined(coalesce(location, asset->metadata.location))]),
    "missingGps": count(photos[defined(asset) && !coalesce(hideLocation, false) && !defined(coalesce(location, asset->metadata.location))]),
    "recent": photos[defined(asset)] | order(_key desc)[0...10]{
      _key,
      "url": asset->url,
      "hasGps": defined(coalesce(location, asset->metadata.location))
    }
  }
}`

export type StudioHubQueryResult = {
  hasPhotosDraft: boolean
  photos: {
    total: number
    withGps: number
    missingGps: number
    recent: Array<{_key: string; url: string | null; hasGps: boolean}>
  } | null
}