import type {Metadata} from 'next'
import {notFound} from 'next/navigation'

import BuiltWithPills from '@/app/components/BuiltWithPills'
import ProjectTraitPills from '@/app/components/ProjectTraitPills'
import FlowDiagram from '@/app/components/FlowDiagram'
import LoadError, {WORK_LOAD_ERROR} from '@/app/components/LoadError'
import ProjectDetails from '@/app/components/ProjectDetails'
import ProjectGallery from '@/app/components/ProjectGallery'
import DemoEmbed from '@/app/components/DemoEmbed'
import ProjectPageActions from '@/app/components/ProjectPageActions'
import {getProjectPage, getProjectSlugs, getSite} from '@/lib/content'
import {devProjectDemoForSlug} from '@/lib/projectDemoDevFixture'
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
  const [site, page] = await Promise.all([getSite(), getProjectPage(slug)])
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
  const demo = project.demo ?? devProjectDemoForSlug(project.slug)
  const projectActions =
    visitLink || sourceLink ? (
      <ProjectPageActions visit={visitLink} github={sourceLink} newTabNote={site.newTabNote} />
    ) : null
  const actionsInHero = project.photos.length > 0 ? projectActions : null

  return (
    <article className="work-detail-inner work-project-page">
      {site.loadError ? <LoadError>{WORK_LOAD_ERROR}</LoadError> : null}

      {project.photos.length > 0 ? (
        <div className="work-project-page__hero">
          <ProjectGallery
            photos={project.photos}
            labels={{
              ariaLabel: labels.galleryAriaLabel,
              openPhotoLabel: labels.openPhotoLabel,
              previousLabel: labels.previousPhotoLabel,
              nextLabel: labels.nextPhotoLabel,
              closeLabel: labels.closePhotoLabel,
            }}
            actions={actionsInHero}
          />
        </div>
      ) : null}

      <h1 className="work-project-page__title">{project.name}</h1>

      <ProjectTraitPills
        trait={project.trait}
        isClientWork={project.isClientWork}
        traitNote={project.traitNote}
        labels={labels.filterLabels}
        className="work-project-page__traits"
      />

      {project.description ? <p className="work-project-page__desc">{project.description}</p> : null}

      {labels.builtWithHeading || project.builtWith.length > 0 ? (
        <section className="work-project-page__block">
          {labels.builtWithHeading ? (
            <h2 className="work-project-page__subhead">{labels.builtWithHeading}</h2>
          ) : null}
          <BuiltWithPills items={project.builtWith} />
        </section>
      ) : null}

      {projectActions && !actionsInHero ? (
        <ProjectPageActions
          className="work-project-page__cta"
          visit={visitLink}
          github={sourceLink}
          newTabNote={site.newTabNote}
        />
      ) : null}

      {demo ? <DemoEmbed demo={demo} /> : null}

      {project.howItWorks.length > 0 ? (
        <section className="work-project-page__block">
          {labels.howItWorksHeading ? (
            <h2 className="work-project-page__subhead">{labels.howItWorksHeading}</h2>
          ) : null}
          <FlowDiagram steps={project.howItWorks} size="md" />
        </section>
      ) : null}

      {project.details.length > 0 ? (
        <div className="work-project-page__block">
          <ProjectDetails blocks={project.details} newTabNote={site.newTabNote} />
        </div>
      ) : null}
    </article>
  )
}