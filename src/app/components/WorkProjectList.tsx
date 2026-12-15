'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'

import type {ProjectRow} from '@/lib/content'

import SanityImage from './SanityImage'

export default function WorkProjectList({
  pageName,
  projectCountLabel,
  projects,
}: {
  pageName: string
  projectCountLabel: string
  projects: ProjectRow[]
}) {
  const pathname = usePathname()
  const activeSlug = pathname.startsWith('/work/') ? pathname.split('/')[2] : undefined
  const isWorkIndex = pathname === '/work'

  return (
    <aside
      className={`work-project-list${isWorkIndex ? ' work-project-list--mobile-index' : ''}`}
      aria-label={pageName}
    >
      {pageName ? <h1 className="work-project-list__title">{pageName}</h1> : null}
      {projectCountLabel ? <p className="work-project-list__count">{projectCountLabel}</p> : null}
      <ul className="work-project-list__items">
        {projects.map((project) => {
          const on = project.slug === activeSlug
          const thumb = project.photos[0]
          return (
            <li key={project._id}>
              <Link
                href={`/work/${project.slug}`}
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
                <span>{project.name}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}