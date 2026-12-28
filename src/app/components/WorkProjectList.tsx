'use client'

import Link from 'next/link'
import {usePathname, useSearchParams} from 'next/navigation'
import {useMemo} from 'react'

import type {ProjectRow, WorkFilterLabels} from '@/lib/content'
import {filterWorkProjects, parseWorkFilterState, projectCountLine, workFilterSearch} from '@/lib/workFilters'

import ProjectMotion from './ProjectMotion'
import SanityImage from './SanityImage'
import WorkListFisheyePortal from './WorkListFisheyePortal'
import WorkTraitFilters from './WorkTraitFilters'

export default function WorkProjectList({
  pageName,
  projectCountLabel,
  filterLabels,
  projects,
}: {
  pageName: string
  projectCountLabel: string
  filterLabels: WorkFilterLabels
  projects: ProjectRow[]
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeSlug = pathname.startsWith('/work/') ? pathname.split('/')[2] : undefined
  const isWorkIndex = pathname === '/work'

  const filterState = useMemo(() => parseWorkFilterState(searchParams), [searchParams])
  const visibleProjects = useMemo(() => filterWorkProjects(projects, filterState), [projects, filterState])
  const countLine = projectCountLine(projectCountLabel, visibleProjects.length, projects.length)
  const searchSuffix = workFilterSearch(filterState)

  const listClass = `work-project-list${isWorkIndex ? ' work-project-list--mobile-index' : ''}`
  const spacerClass = `work-project-list-spacer${isWorkIndex ? ' work-project-list--mobile-index' : ''}`

  const list = (
    <aside className={listClass} aria-label={pageName}>
      {pageName ? <h1 className="work-project-list__title">{pageName}</h1> : null}
      <WorkTraitFilters labels={filterLabels} />
      {countLine ? <p className="work-project-list__count">{countLine}</p> : null}
      {visibleProjects.length === 0 && filterLabels.traitFilterEmptyMessage ? (
        <p className="work-project-list__empty">{filterLabels.traitFilterEmptyMessage}</p>
      ) : null}
      <ul className="work-project-list__items">
        {visibleProjects.map((project, index) => {
          const on = project.slug === activeSlug
          const thumb = project.photos[0]
          return (
            <ProjectMotion
              as="li"
              key={project._id}
              delayMs={Math.min(index * 35, 280)}
            >
              <Link
                href={`/work/${project.slug}${searchSuffix}`}
                className={`work-project-list__link${on ? ' work-project-list__link--on' : ''}`}
                aria-current={on ? 'page' : undefined}
              >
                <span className="work-project-list__thumb-wrap" aria-hidden={thumb ? undefined : true}>
                  {thumb ? (
                    <SanityImage
                      src={thumb.url}
                      alt=""
                      width={56}
                      height={42}
                      sizes="56px"
                      className="work-project-list__thumb"
                    />
                  ) : (
                    <span className="work-project-list__thumb work-project-list__thumb--empty" />
                  )}
                </span>
                <span className="work-project-list__copy">
                  <span className="work-project-list__name">{project.name}</span>
                  {project.description ? (
                    <span className="work-project-list__blurb">{project.description}</span>
                  ) : null}
                </span>
              </Link>
            </ProjectMotion>
          )
        })}
      </ul>
    </aside>
  )

  return (
    <WorkListFisheyePortal spacerClassName={spacerClass}>{list}</WorkListFisheyePortal>
  )
}