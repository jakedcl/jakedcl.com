import {notFound} from 'next/navigation'
import {Suspense} from 'react'

import WorkProjectList from '@/app/components/WorkProjectList'
import {E2E_WORK_FILTER_LABELS, E2E_WORK_PROJECTS} from '@/lib/e2e/workFilterFixture'

export const dynamic = 'force-dynamic'

export default function WorkFilterE2EFixturePage() {
  if (process.env.E2E_WORK_FILTER_FIXTURE !== '1') notFound()

  return (
    <div className="work-shell work-e2e-fixture">
      <Suspense fallback={null}>
        <WorkProjectList
          pageName="Work"
          projectCountLabel="3 projects"
          filterLabels={E2E_WORK_FILTER_LABELS}
          projects={E2E_WORK_PROJECTS}
        />
      </Suspense>
    </div>
  )
}