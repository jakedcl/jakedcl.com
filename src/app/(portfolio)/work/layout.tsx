import {Suspense} from 'react'

import WorkProjectList from '@/app/components/WorkProjectList'
import {getProjectsPage} from '@/lib/content'

export const revalidate = 60

export default async function WorkLayout({children}: {children: React.ReactNode}) {
  const page = await getProjectsPage()

  return (
    <div className="work-shell">
      <Suspense fallback={<div className="work-project-list work-project-list--fallback" aria-hidden />}>
        <WorkProjectList
          pageName={page.pageName}
          projectCountLabel={page.projectCountLabel}
          filterLabels={page.filterLabels}
          projects={page.projects}
        />
      </Suspense>
      <div className="work-detail">{children}</div>
    </div>
  )
}