import {notFound} from 'next/navigation'

import LoadError, {WORK_LOAD_ERROR} from '@/app/components/LoadError'
import ProjectIndex from '@/app/components/ProjectIndex'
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

  const first = page.projects.find((p) => p.slug)

  return (
    <div className="work-detail-inner work-index-mobile">
      {first ? <WorkDesktopRedirect firstSlug={first.slug} /> : null}
      {site.loadError ? <LoadError>{WORK_LOAD_ERROR}</LoadError> : null}
      <ProjectIndex
        projects={page.projects}
        visitSiteLabel={page.visitSiteLabel}
        sourceLabel={page.sourceLabel}
        newTabNote={site.newTabNote}
      />
    </div>
  )
}