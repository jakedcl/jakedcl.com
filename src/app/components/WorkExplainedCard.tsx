import Link from 'next/link'

import type {FeaturedProject} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {projectExternalActions} from '@/lib/projectExternalActions'

import NewTabNote from './NewTabNote'
import ProjectMotion from './ProjectMotion'
import SanityImage from './SanityImage'

export default function WorkExplainedCard({
  project,
  labels,
  newTabNote,
  motionDelayMs = 0,
}: {
  project: FeaturedProject
  labels: {detailsLinkLabel: string; visitSiteLabel: string; sourceLabel: string}
  newTabNote: string
  motionDelayMs?: number
}) {
  const photo = project.photos[0]
  const {visit, github} = projectExternalActions(
    {link: project.link, githubUrl: project.githubUrl},
    labels,
  )

  return (
    <ProjectMotion as="article" className="work-explained-card" delayMs={motionDelayMs}>
      {photo ? (
        <Link href={`/work/${project.slug}`} className="work-explained-card__media">
          <SanityImage
            src={photo.url}
            alt={photo.alt}
            width={photo.width ?? 1200}
            height={photo.height ?? 800}
            sizes="(min-width: 900px) 300px, 100vw"
            className="work-explained-card__img"
          />
        </Link>
      ) : null}
      <div className="work-explained-card__body">
        <h3 className="work-explained-card__title">
          <Link href={`/work/${project.slug}`} className={contentLinkClass}>
            {project.name}
          </Link>
        </h3>
        {project.description ? <p className="work-explained-card__desc">{project.description}</p> : null}
        <ul className="work-explained-card__links">
          {labels.detailsLinkLabel ? (
            <li>
              <Link href={`/work/${project.slug}`} className={contentLinkClass}>
                {labels.detailsLinkLabel}
              </Link>
            </li>
          ) : null}
          {visit ? (
            <li>
              <a
                href={visit.href}
                className={contentLinkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                {visit.label}
                <NewTabNote note={newTabNote} />
              </a>
            </li>
          ) : null}
          {github ? (
            <li>
              <a
                href={github.href}
                className={contentLinkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                {github.label}
                <NewTabNote note={newTabNote} />
              </a>
            </li>
          ) : null}
        </ul>
      </div>
    </ProjectMotion>
  )
}