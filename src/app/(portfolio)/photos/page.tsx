import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'

import LoadError, {PAGE_LOAD_ERROR} from '@/app/components/LoadError'
import PhotosGallery from '@/app/components/PhotosGallery'
import { getPhotosPage, getSite } from '@/lib/content'
import { PHOTOS_LABELS as labels } from '@/lib/labels'
import { autoSeo, pageMetadata } from '@/lib/metadata'
import { portfolioBody } from '@/lib/portfolioUi'
import { ESRI_IMAGERY_URL, esriTile } from '@/lib/photoMapBasemap'
import { openingTiles } from '@/lib/photoMapView'
import { shuffle } from '@/lib/shuffle'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite()
  return {
    ...pageMetadata(site, autoSeo(site, site.photosNavLabel, site.shortBio, site.search.photos), '/photos'),
    robots: {index: false, follow: false},
  }
}

/** The map's first pictures, asked for while its code is still on the way. */
function MapPreload() {
  return (
    <>
      <link rel="preconnect" href="https://cdn.sanity.io" />
      <link rel="preconnect" href={new URL(ESRI_IMAGERY_URL).origin} crossOrigin="anonymous" />
      {openingTiles().flatMap(({ media, tiles }) => tiles.map(({ z, x, y }) => (
        <link
          key={`${media} ${x} ${y}`}
          rel="preload"
          as="fetch"
          crossOrigin="anonymous"
          fetchPriority="low"
          media={media}
          href={esriTile(ESRI_IMAGERY_URL, z, x, y)}
        />
      )))}
    </>
  )
}

export default async function PhotosPage() {
  // Render a fresh order for each request. Sanity still caches the photo data.
  await connection()
  const [site, page] = await Promise.all([getSite(), getPhotosPage()])
  if (!page.loadError && page.photos.length === 0) notFound()

  const loadError = site.loadError || page.loadError
  return (
    <main>
      {page.photos.some(({ location }) => location) ? <MapPreload /> : null}
      {loadError || page.intro ? (
        <div className="photos-intro">
          {loadError ? <LoadError>{PAGE_LOAD_ERROR}</LoadError> : null}
          {page.intro ? <p className={portfolioBody}>{page.intro}</p> : null}
        </div>
      ) : null}
      <PhotosGallery
        photos={shuffle(page.photos)}
        labels={{
          ariaLabel: labels.galleryAriaLabel,
          openPhotoLabel: labels.openPhotoLabel,
          previousLabel: labels.previousPhotoLabel,
          nextLabel: labels.nextPhotoLabel,
          closeLabel: labels.closePhotoLabel,
        }}
      />
    </main>
  )
}
