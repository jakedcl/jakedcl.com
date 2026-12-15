import WorkProjectList from '@/app/components/WorkProjectList'
import {getProjectsPage} from '@/lib/content'

export const revalidate = 60

export default async function WorkLayout({children}: {children: React.ReactNode}) {
  const page = await getProjectsPage()

  return (
    <div className="work-shell">
      <WorkProjectList
        pageName={page.pageName}
        projectCountLabel={page.projectCountLabel}
        projects={page.projects}
      />
      <div className="work-detail">{children}</div>
    </div>
  )
}