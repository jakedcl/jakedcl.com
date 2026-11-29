import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import PhotosMasonry from '@/app/components/PhotosMasonry'
import SectionPageShell from '@/app/components/SectionPageShell'
import { getPhotosPage, getSite } from '@/lib/content'
import { pageMetadata } from '@/lib/metadata'
import { portfolioBody, portfolioSpaceNudge } from '@/lib/portfolioUi'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getSite(), getPhotosPage()])
  return pageMetadata(site, page.seo, '/photos')
}

export default async function PhotosPage() {
  const [site, page] = await Promise.all([getSite(), getPhotosPage()])
  if (!page.loadError && !page.pageName) notFound()

  const labels = page.labels

  return (
    <SectionPageShell loadError={site.loadError || page.loadError}>
      {page.intro ? <p className={`${portfolioBody} ${portfolioSpaceNudge}`}>{page.intro}</p> : null}
      <div className="relative left-1/2 w-[min(100vw-2.5rem,72rem)] max-w-none -translate-x-1/2">
        <PhotosMasonry
          photos={page.photos}
          labels={{
            ariaLabel: labels.galleryAriaLabel,
            openPhotoLabel: labels.openPhotoLabel,
            previousLabel: labels.previousPhotoLabel,
            nextLabel: labels.nextPhotoLabel,
            closeLabel: labels.closePhotoLabel,
          }}
        />
      </div>
    </SectionPageShell>
  )
}