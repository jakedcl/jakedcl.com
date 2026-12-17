import {notFound} from 'next/navigation'
import {Suspense} from 'react'

import LoadError, {WORK_LOAD_ERROR} from '@/app/components/LoadError'
import WorkDesktopRedirect from '@/app/components/WorkDesktopRedirect'
import {getProjectsPage, getSite} from '@/lib/content'
import {pageMetadata} from '@/lib/metadata'

export const revalidate = 60

export async function generateMetadata() {
  const [site, page] = await Promise.all([getSite(), getProjectsPage()])
  return pageMetadata(site, page.seo, '/work')
}

export default async function ProjectsPage() {
  const [site, page] = await Promise.all([getSite(), getProjectsPage()])
  if (page.loadError) {
    return (
      <div className="work-detail-inner">
        <LoadError>{WORK_LOAD_ERROR}</LoadError>
      </div>
    )
  }
  if (!page.pageName) notFound()

  return (
    <div className="work-detail-inner work-index-mobile">
      {page.projects.length > 0 ? (
        <Suspense fallback={null}>
          <WorkDesktopRedirect projects={page.projects} />
        </Suspense>
      ) : null}
      {site.loadError ? <LoadError>{WORK_LOAD_ERROR}</LoadError> : null}
    </div>
  )
}