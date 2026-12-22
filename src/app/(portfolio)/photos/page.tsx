import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import PhotosGallery from '@/app/components/PhotosGallery'
import SectionPageShell from '@/app/components/SectionPageShell'
import { getPhotosPage, getSite } from '@/lib/content'
import { PHOTOS_LABELS as labels } from '@/lib/labels'
import { autoSeo, pageMetadata } from '@/lib/metadata'
import { portfolioBody, portfolioSpaceNudge } from '@/lib/portfolioUi'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite()
  return {
    ...pageMetadata(site, autoSeo(site, site.photosNavLabel, site.shortBio, site.search.photos), '/photos'),
    robots: {index: false, follow: false},
  }
}

export default async function PhotosPage() {
  const [site, page] = await Promise.all([getSite(), getPhotosPage()])
  if (!page.loadError && page.photos.length === 0) notFound()

  return (
    <SectionPageShell loadError={site.loadError || page.loadError}>
      {page.intro ? <p className={`${portfolioBody} ${portfolioSpaceNudge}`}>{page.intro}</p> : null}
      <PhotosGallery
        photos={page.photos}
        labels={{
          ariaLabel: labels.galleryAriaLabel,
          openPhotoLabel: labels.openPhotoLabel,
          previousLabel: labels.previousPhotoLabel,
          nextLabel: labels.nextPhotoLabel,
          closeLabel: labels.closePhotoLabel,
        }}
      />
    </SectionPageShell>
  )
}