'use client'

import Link from 'next/link'
import {usePathname, useSearchParams} from 'next/navigation'
import {useMemo} from 'react'

import type {ProjectRow, WorkFilterLabels} from '@/lib/content'
import {filterWorkProjects, parseWorkFilterState, projectCountLine, workFilterSearch} from '@/lib/workFilters'

import ProjectTraitPills from './ProjectTraitPills'
import SanityImage from './SanityImage'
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

  return (
    <aside
      className={`work-project-list${isWorkIndex ? ' work-project-list--mobile-index' : ''}`}
      aria-label={pageName}
    >
      {pageName ? <h1 className="work-project-list__title">{pageName}</h1> : null}
      <WorkTraitFilters labels={filterLabels} />
      {countLine ? <p className="work-project-list__count">{countLine}</p> : null}
      {visibleProjects.length === 0 && filterLabels.traitFilterEmptyMessage ? (
        <p className="work-project-list__empty">{filterLabels.traitFilterEmptyMessage}</p>
      ) : null}
      <ul className="work-project-list__items">
        {visibleProjects.map((project) => {
          const on = project.slug === activeSlug
          const thumb = project.photos[0]
          return (
            <li key={project._id}>
              <Link
                href={`/work/${project.slug}${searchSuffix}`}
                className={`work-project-list__link${on ? ' work-project-list__link--on' : ''}`}
                aria-current={on ? 'page' : undefined}
              >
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
                  <span className="work-project-list__thumb work-project-list__thumb--empty" aria-hidden />
                )}
                <span className="work-project-list__text">
                  <span className="work-project-list__name">{project.name}</span>
                  <ProjectTraitPills
                    trait={project.trait}
                    isClientWork={project.isClientWork}
                    traitNote={project.traitNote}
                    labels={filterLabels}
                    className="work-project-list__traits"
                  />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}