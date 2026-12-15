import type {Metadata} from 'next'
import {notFound} from 'next/navigation'

import BuiltWithPills from '@/app/components/BuiltWithPills'
import FlowDiagram from '@/app/components/FlowDiagram'
import LogiPartyHowItWorksDiagram from '@/app/components/LogiPartyHowItWorksDiagram'
import LoadError, {WORK_LOAD_ERROR} from '@/app/components/LoadError'
import ProjectDetails from '@/app/components/ProjectDetails'
import ProjectGallery from '@/app/components/ProjectGallery'
import ProjectPageActions from '@/app/components/ProjectPageActions'
import SanityImage from '@/app/components/SanityImage'
import {getProjectPage, getProjectSlugs, getSite, getStackPage} from '@/lib/content'
import {projectExternalActions} from '@/lib/projectExternalActions'
import {pageMetadata} from '@/lib/metadata'

export const revalidate = 60

type Params = {params: Promise<{slug: string}>}

export async function generateStaticParams() {
  const slugs = await getProjectSlugs()
  return slugs.map((slug) => ({slug}))
}

export async function generateMetadata({params}: Params): Promise<Metadata> {
  const {slug} = await params
  const [site, page] = await Promise.all([getSite(), getProjectPage(slug)])
  if (!page.project || !page.labels.pageName) return {}
  return pageMetadata(site, page.project.seo, `/work/${page.project.slug}`, 'article')
}

export default async function ProjectPage({params}: Params) {
  const {slug} = await params
  const [site, page, stackPage] = await Promise.all([
    getSite(),
    getProjectPage(slug),
    getStackPage(),
  ])
  if (page.loadError) {
    return (
      <div className="work-detail-inner">
        <LoadError>{WORK_LOAD_ERROR}</LoadError>
      </div>
    )
  }
  const {project, labels} = page
  if (!project || !labels.pageName) notFound()

  const {visit: visitLink, github: sourceLink} = projectExternalActions(project, labels)
  const hero = project.photos[0]
  const stackIndex = [
    ...stackPage.mainStack,
    ...stackPage.aroundStack,
    ...stackPage.aiTools,
    ...site.sidebarMainStack,
  ]

  return (
    <article className="work-detail-inner work-project-page">
      {site.loadError ? <LoadError>{WORK_LOAD_ERROR}</LoadError> : null}

      {hero ? (
        <div className="work-project-page__hero">
          <SanityImage
            src={hero.url}
            alt={hero.alt}
            width={hero.width ?? 1400}
            height={hero.height ?? 900}
            sizes="(min-width: 900px) 900px, 100vw"
            className="work-project-page__hero-img"
          />
        </div>
      ) : null}

      <h1 className="work-project-page__title">{project.name}</h1>

      {project.description ? <p className="work-project-page__desc">{project.description}</p> : null}

      {labels.builtWithHeading || project.builtWith.length > 0 ? (
        <section className="work-project-page__block">
          {labels.builtWithHeading ? (
            <h2 className="work-project-page__subhead">{labels.builtWithHeading}</h2>
          ) : null}
          <BuiltWithPills names={project.builtWith} stackIndex={stackIndex} />
        </section>
      ) : null}

      <ProjectPageActions
        className="work-project-page__cta"
        visit={visitLink}
        github={sourceLink}
        newTabNote={site.newTabNote}
      />

      {labels.howItWorksHeading ||
      project.howItWorks.length > 0 ||
      slug === 'logiparty' ? (
        <section className="work-project-page__block">
          {labels.howItWorksHeading ? (
            <h2 className="work-project-page__subhead">{labels.howItWorksHeading}</h2>
          ) : null}
          {slug === 'logiparty' ? (
            <LogiPartyHowItWorksDiagram />
          ) : (
            <FlowDiagram steps={project.howItWorks} size="md" />
          )}
        </section>
      ) : null}

      {project.photos.length > 1 ? (
        <ProjectGallery
          photos={project.photos}
          labels={{
            ariaLabel: labels.galleryAriaLabel,
            openPhotoLabel: labels.openPhotoLabel,
            previousLabel: labels.previousPhotoLabel,
            nextLabel: labels.nextPhotoLabel,
            closeLabel: labels.closePhotoLabel,
          }}
        />
      ) : null}

      {project.details.length > 0 ? (
        <div className="work-project-page__block">
          <ProjectDetails blocks={project.details} newTabNote={site.newTabNote} />
        </div>
      ) : null}
    </article>
  )
}