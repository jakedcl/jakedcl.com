import Link from 'next/link'

import type {FeaturedProject} from '@/lib/content'
import {contentLinkClass, contentLinkMarkUnderlineClass} from '@/lib/contentLink'
import {projectExternalActions} from '@/lib/projectExternalActions'

import ExternalLinkArrow from './ExternalLinkArrow'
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
  const opensLiveSite = Boolean(visit)
  const titleId = `work-explained-${project._id}-title`
  const descriptionId = `work-explained-${project._id}-description`
  const hasDescription = Boolean(project.description)
  const stretchedDescribedBy = hasDescription ? descriptionId : undefined
  const workHref = `/work/${project.slug}`

  return (
    <ProjectMotion
      as="article"
      className="work-explained-card portfolio-stretched-link-host"
      delayMs={motionDelayMs}
    >
      {opensLiveSite && visit ? (
        <a
          href={visit.href}
          target="_blank"
          rel="noopener noreferrer"
          className="portfolio-stretched-link"
          aria-labelledby={titleId}
          aria-describedby={stretchedDescribedBy}
        >
          <NewTabNote note={newTabNote} />
        </a>
      ) : (
        <Link
          href={workHref}
          className="portfolio-stretched-link"
          aria-labelledby={titleId}
          aria-describedby={stretchedDescribedBy}
        />
      )}
      {photo ? (
        <div className="work-explained-card__media">
          <SanityImage
            src={photo.url}
            alt={photo.alt}
            width={photo.width ?? 1200}
            height={photo.height ?? 800}
            sizes="(min-width: 900px) 300px, 100vw"
            className="work-explained-card__img"
          />
        </div>
      ) : null}
      <div className="work-explained-card__body">
        <h3 id={titleId} className="work-explained-card__title">
          <span className="work-explained-card__title-mark">
            <span
              className={`work-explained-card__title-text ${contentLinkMarkUnderlineClass}`}
            >
              {project.name}
            </span>
            {opensLiveSite ? <ExternalLinkArrow /> : null}
          </span>
        </h3>
        {project.description ? (
          <p id={descriptionId} className="work-explained-card__desc">
            {project.description}
          </p>
        ) : null}
        {opensLiveSite && labels.detailsLinkLabel ? (
          <ul className="work-explained-card__links portfolio-stretched-link-interactive">
            <li>
              <Link href={workHref} className={contentLinkClass}>
                {labels.detailsLinkLabel}
              </Link>
            </li>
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
        ) : github ? (
          <ul className="work-explained-card__links portfolio-stretched-link-interactive">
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
          </ul>
        ) : null}
      </div>
    </ProjectMotion>
  )
}