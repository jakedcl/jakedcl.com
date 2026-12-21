import Link from 'next/link'
import {notFound} from 'next/navigation'

import BioCopy from '@/app/components/BioCopy'
import FlowDiagram from '@/app/components/FlowDiagram'
import LoadError, {PAGE_LOAD_ERROR} from '@/app/components/LoadError'
import {EducationCertRows, ExperienceRows} from '@/app/components/ResumeRows'
import SanityImage from '@/app/components/SanityImage'
import StackEqualGrid from '@/app/components/StackEqualGrid'
import type {HowItWorksStep, WorkflowStep} from '@/lib/content'
import {getAboutPage, getSite, getStackPage} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {pageMetadata} from '@/lib/metadata'

export const revalidate = 60

export async function generateMetadata() {
  const [site, page] = await Promise.all([getSite(), getAboutPage()])
  return pageMetadata(site, page.seo, '/about')
}

function workflowToFlow(steps: WorkflowStep[]): HowItWorksStep[] {
  return steps.map((step) => ({
    _key: step._key,
    title: step.title,
    body: step.body,
    iconSlug: '',
    accent: step.accent,
  }))
}

export default async function AboutPage() {
  const [site, page, stackPage] = await Promise.all([getSite(), getAboutPage(), getStackPage()])
  if (!page.loadError && !page.pageName) notFound()

  const stackHeading = site.stackNavLabel || stackPage.pageName
  const stackItems = stackPage.loadError ? [] : stackPage.unifiedStack

  return (
    <main className="opt1-main">
      {site.loadError || page.loadError ? <LoadError>{PAGE_LOAD_ERROR}</LoadError> : null}

      {page.pageName ? <h1 className="opt1-page-title">{page.pageName}</h1> : null}

      <div className="about-intro">
        {page.body.length > 0 ? (
          <div className="about-prose portfolio-gap-prose">
            <BioCopy blocks={page.body} newTabNote={site.newTabNote} />
          </div>
        ) : null}

        {page.photos.length > 0 ? (
          <div className="about-intro__photo-column">
            <div className="about-intro__photos">
              {page.photos.map((photo, index) => (
                <SanityImage
                  key={photo.url + String(index)}
                  src={photo.url}
                  alt={photo.alt}
                  width={photo.width ?? 900}
                  height={photo.height ?? 600}
                  sizes="(min-width: 900px) 10.5rem, calc(50vw - 1.75rem)"
                  className="about-photo"
                />
              ))}
            </div>
            {page.photoColumnLinkLabel && page.photoColumnLinkHref ? (
              <Link href={page.photoColumnLinkHref} className={contentLinkClass}>
                {page.photoColumnLinkLabel}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="about-full-width">
        {stackItems.length > 0 && stackHeading ? (
          <section id="stack" className="opt1-section about-stack-section">
            <h2 className="opt1-section__title">{stackHeading}</h2>
            <StackEqualGrid items={stackItems} />
          </section>
        ) : null}

        {page.experienceHeading || page.roles.length > 0 ? (
          <section className="opt1-section">
            {page.experienceHeading ? (
              <h2 className="opt1-section__title">{page.experienceHeading}</h2>
            ) : null}
            <ExperienceRows roles={page.roles} />
          </section>
        ) : null}

        {page.educationHeading || page.education.length > 0 || page.certifications.length > 0 ? (
          <section className="opt1-section">
            {page.educationHeading ? (
              <h2 className="opt1-section__title">{page.educationHeading}</h2>
            ) : null}
            <EducationCertRows
              education={page.education}
              certifications={page.certifications}
              newTabNote={site.newTabNote}
            />
          </section>
        ) : null}

        {!stackPage.loadError && (stackPage.workflowHeading || stackPage.workflowSteps.length > 0) ? (
          <section className="opt1-section">
            {stackPage.workflowHeading ? (
              <h2 className="opt1-section__title">{stackPage.workflowHeading}</h2>
            ) : null}
            <FlowDiagram steps={workflowToFlow(stackPage.workflowSteps)} size="md" />
            {stackPage.workflowSourceNote ? (
              <p className="opt1-muted">{stackPage.workflowSourceNote}</p>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  )
}