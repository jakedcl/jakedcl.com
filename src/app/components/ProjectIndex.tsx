import Link from 'next/link'

import type { ProjectRow as Project } from '@/lib/content'
import { contentLinkMarkClass, contentLinkRowClass } from '@/lib/contentLink'
import { projectExternalActions } from '@/lib/projectExternalActions'
import {
  portfolioBodySecondary,
  portfolioSpaceTight,
  portfolioTextPrimary,
} from '@/lib/portfolioUi'
import type { ProjectPageAction } from './ProjectPageActions'
import PhotoRotator from './PhotoRotator'
import ProjectPageActions from './ProjectPageActions'

function ProjectRowCopy({ project }: { project: Project }) {
  const nameId = `project-${project._id}-name`
  const descriptionId = `project-${project._id}-description`
  return (
    <div className="project-row-copy min-w-0">
      <p
        id={nameId}
        className={`${contentLinkMarkClass} font-medium ${portfolioTextPrimary} underline decoration-ink/30 underline-offset-[3px]`}
      >
        {project.name}
      </p>
      {project.description ? (
        <p
          id={descriptionId}
          className={`line-clamp-4 ${portfolioBodySecondary} ${portfolioSpaceTight}`}
        >
          {project.description}
        </p>
      ) : null}
    </div>
  )
}

function ProjectRowMedia({ project }: { project: Project }) {
  if (project.photos.length === 0) return null
  return (
    <div className="project-row-photo w-[7rem] shrink-0 sm:w-[11rem]">
      <PhotoRotator photos={project.photos} sizes="(min-width: 640px) 11rem, 7rem" />
    </div>
  )
}

function ProjectRowLayout({
  project,
  visit,
  github,
  newTabNote,
}: {
  project: Project
  visit: ProjectPageAction | null
  github: ProjectPageAction | null
  newTabNote: string
}) {
  const hasPhoto = project.photos.length > 0
  const gridClass = hasPhoto
    ? 'project-row-with-photo'
    : 'project-row-no-photo'

  return (
    <div className={`project-row-layout ${gridClass} gap-y-3 sm:items-center`}>
      <ProjectRowCopy project={project} />
      <div className="project-row-trailing flex items-center justify-start gap-3 sm:contents">
        <div className="project-row-actions-slot portfolio-stretched-link-interactive relative flex items-center justify-start">
          {visit || github ? (
            <ProjectPageActions visit={visit} github={github} newTabNote={newTabNote} />
          ) : null}
        </div>
        {hasPhoto ? <ProjectRowMedia project={project} /> : null}
      </div>
    </div>
  )
}

function ProjectRow({
  project,
  visitSiteLabel,
  sourceLabel,
  newTabNote,
}: {
  project: Project
  visitSiteLabel: string
  sourceLabel: string
  newTabNote: string
}) {
  const rowShell = `group relative py-5 -mx-2 px-2 hover:bg-cream/70`
  const rowClass = contentLinkRowClass
  const nameId = `project-${project._id}-name`
  const descriptionId = `project-${project._id}-description`
  const { visit, github } = projectExternalActions(project, {
    visitSiteLabel,
    sourceLabel,
  })

  if (!project.slug) {
    return (
      <li>
        <div className={rowShell}>
          <ProjectRowLayout
            project={project}
            visit={visit}
            github={github}
            newTabNote={newTabNote}
          />
        </div>
      </li>
    )
  }

  return (
    <li>
      <div className={`${rowClass} ${rowShell} portfolio-stretched-link-host`}>
        <Link
          href={`/work/${project.slug}`}
          aria-labelledby={nameId}
          {...(project.description ? { 'aria-describedby': descriptionId } : {})}
          className="portfolio-stretched-link"
        />
        <ProjectRowLayout
          project={project}
          visit={visit}
          github={github}
          newTabNote={newTabNote}
        />
      </div>
    </li>
  )
}

/** Every project as a row: name and short description, screenshots rotating on the right. */
export default function ProjectIndex({
  projects,
  visitSiteLabel,
  sourceLabel,
  newTabNote,
}: {
  projects: Project[]
  visitSiteLabel: string
  sourceLabel: string
  newTabNote: string
}) {
  if (projects.length === 0) return null

  return (
    <ul className="divide-y divide-ink/10">
      {projects.map((project) => (
        <ProjectRow
          key={project._id}
          project={project}
          visitSiteLabel={visitSiteLabel}
          sourceLabel={sourceLabel}
          newTabNote={newTabNote}
        />
      ))}
    </ul>
  )
}