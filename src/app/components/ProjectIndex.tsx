import Link from 'next/link'

import type { ProjectRow as Project } from '@/lib/content'
import { contentLinkMarkClass, contentLinkRowClass } from '@/lib/contentLink'
import { projectExternalActions } from '@/lib/projectExternalActions'
import {
  portfolioBodySecondary,
  portfolioSpaceTight,
  portfolioTextPrimary,
} from '@/lib/portfolioUi'
import PhotoRotator from './PhotoRotator'
import ProjectPageActions from './ProjectPageActions'

function RowContent({ project }: { project: Project }) {
  const nameId = `project-${project._id}-name`
  const descriptionId = `project-${project._id}-description`
  return (
    <>
      <div className="min-w-0 flex-1">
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
      {project.photos.length > 0 ? (
        <div className="w-[7rem] shrink-0 sm:w-[11rem]">
          <PhotoRotator photos={project.photos} sizes="(min-width: 640px) 11rem, 7rem" />
        </div>
      ) : null}
    </>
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-6">
            <RowContent project={project} />
            {visit || github ? (
              <ProjectPageActions
                className="relative z-[2] shrink-0 self-end sm:self-center sm:ml-auto"
                visit={visit}
                github={github}
                newTabNote={newTabNote}
              />
            ) : null}
          </div>
        </div>
      </li>
    )
  }

  return (
    <li>
      <div className={`${rowClass} ${rowShell}`}>
        <Link
          href={`/work/${project.slug}`}
          aria-labelledby={nameId}
          {...(project.description ? { 'aria-describedby': descriptionId } : {})}
          className="portfolio-stretched-link"
        />
        <div className="relative z-0 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-6">
          <RowContent project={project} />
          {visit || github ? (
            <ProjectPageActions
              className="relative z-[2] shrink-0 self-end sm:self-center sm:ml-auto"
              visit={visit}
              github={github}
              newTabNote={newTabNote}
            />
          ) : null}
        </div>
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