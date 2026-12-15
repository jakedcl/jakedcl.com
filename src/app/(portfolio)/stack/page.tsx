import {notFound} from 'next/navigation'

import FlowDiagram from '@/app/components/FlowDiagram'
import LoadError, {PAGE_LOAD_ERROR} from '@/app/components/LoadError'
import {SkillsList} from '@/app/components/ResumeSections'
import StackIcon from '@/app/components/StackIcon'
import type {HowItWorksStep, StackIconRef, WorkflowStep} from '@/lib/content'
import {getSite, getStackPage} from '@/lib/content'
import {pageMetadata} from '@/lib/metadata'

export const revalidate = 60

export async function generateMetadata() {
  const [site, page] = await Promise.all([getSite(), getStackPage()])
  return pageMetadata(site, page.seo, '/stack')
}

function StackGrid({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  return (
    <ul className="stack-page-grid">
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          <StackIcon slug={item.iconSlug} name={item.name} size={28} />
          <b>{item.name}</b>
          {item.roleLabel ? <span>{item.roleLabel}</span> : null}
        </li>
      ))}
    </ul>
  )
}

function StackChips({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  return (
    <ul className="stack-page-chips">
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          <StackIcon slug={item.iconSlug} name={item.name} size={18} />
          <span>{item.name}</span>
        </li>
      ))}
    </ul>
  )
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

export default async function StackPage() {
  const [site, page] = await Promise.all([getSite(), getStackPage()])
  if (page.loadError) {
    return (
      <main className="opt1-main">
        <LoadError>{PAGE_LOAD_ERROR}</LoadError>
      </main>
    )
  }
  if (!page.pageName) notFound()

  const stackTitle = site.stackNavLabel || page.pageName

  const hasIconStack =
    page.mainStack.length > 0 || page.aroundStack.length > 0 || page.aiTools.length > 0
  const hasNewStackContent =
    hasIconStack || !!page.summary || page.workflowSteps.length > 0

  return (
    <main className="opt1-main">
      {site.loadError ? <LoadError>{PAGE_LOAD_ERROR}</LoadError> : null}
      <h1 className="opt1-page-title">{stackTitle}</h1>
      {page.summary ? <p className="opt1-page-lede">{page.summary}</p> : null}

      {page.mainStackHeading || page.mainStack.length > 0 ? (
        <section className="opt1-section">
          {page.mainStackHeading ? <h2 className="opt1-section__title">{page.mainStackHeading}</h2> : null}
          <StackGrid items={page.mainStack} />
        </section>
      ) : null}

      {page.aroundHeading || page.aroundStack.length > 0 ? (
        <section className="opt1-section">
          {page.aroundHeading ? <h2 className="opt1-section__title">{page.aroundHeading}</h2> : null}
          <StackChips items={page.aroundStack} />
        </section>
      ) : null}

      {page.aiToolsHeading || page.aiTools.length > 0 ? (
        <section className="opt1-section">
          {page.aiToolsHeading ? <h2 className="opt1-section__title">{page.aiToolsHeading}</h2> : null}
          <StackChips items={page.aiTools} />
        </section>
      ) : null}

      {page.workflowHeading || page.workflowSteps.length > 0 ? (
        <section className="opt1-section">
          {page.workflowHeading ? <h2 className="opt1-section__title">{page.workflowHeading}</h2> : null}
          <FlowDiagram steps={workflowToFlow(page.workflowSteps)} size="md" />
          {page.workflowSourceNote ? <p className="opt1-muted">{page.workflowSourceNote}</p> : null}
        </section>
      ) : null}

      {!hasNewStackContent && page.legacyGroups.length > 0 ? (
        <section className="opt1-section">
          <SkillsList groups={page.legacyGroups} />
        </section>
      ) : null}
    </main>
  )
}