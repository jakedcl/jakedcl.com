import Link from 'next/link'

import LoadError, {PAGE_LOAD_ERROR} from '@/app/components/LoadError'
import Opt1SignalCtaLink from '@/app/components/Opt1SignalCtaLink'
import MainStackRow from '@/app/components/MainStackRow'
import WorkExplainedCard from '@/app/components/WorkExplainedCard'
import {getHome, getProjectsPage, getSite, homeContactLinks, type Site} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {serializeJsonLd} from '@/lib/safeWeb'

export const revalidate = 60

export default async function HomePage() {
  const [site, home, workPage] = await Promise.all([getSite(), getHome(), getProjectsPage()])

  const contacts = homeContactLinks(site.footerLinks)
  const email = contacts.find((l) => l.href.startsWith('mailto:'))

  const workLabels = {
    detailsLinkLabel: workPage.detailsLinkLabel,
    visitSiteLabel: workPage.visitSiteLabel,
    sourceLabel: workPage.sourceLabel,
  }

  return (
    <main className="opt1-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: serializeJsonLd(structuredData(site))}}
      />

      {site.loadError || home.loadError ? <LoadError>{PAGE_LOAD_ERROR}</LoadError> : null}

      {(home.headline || home.intro || home.emailMeLabel || home.seeWorkLabel) && (
        <header className="opt1-hero">
          {home.headline ? <h1 className="opt1-hero__title">{home.headline}</h1> : null}
          {home.intro ? <p className="opt1-hero__lede">{home.intro}</p> : null}
          {(email && home.emailMeLabel) || home.seeWorkLabel ? (
            <div className="opt1-hero__actions">
              {email && home.emailMeLabel ? (
                <Opt1SignalCtaLink href={email.href} variant="solid">
                  {home.emailMeLabel}
                </Opt1SignalCtaLink>
              ) : null}
              {home.seeWorkLabel ? (
                <Opt1SignalCtaLink href="/work" variant="outline">
                  {home.seeWorkLabel}
                </Opt1SignalCtaLink>
              ) : null}
            </div>
          ) : null}
        </header>
      )}

      {home.mainStackHeading || home.mainStack.length > 0 ? (
        <section className="opt1-section" aria-labelledby="home-main-stack">
          <div className="opt1-section__head">
            {home.mainStackHeading ? (
              <h2 id="home-main-stack" className="opt1-section__title">
                {home.mainStackHeading}
              </h2>
            ) : null}
          </div>
          <MainStackRow items={home.mainStack} />
        </section>
      ) : null}

      {home.workExplainedHeading || home.featured.length > 0 ? (
        <section className="opt1-section" aria-labelledby="home-work-explained">
          <div className="opt1-section__head">
            {home.workExplainedHeading ? (
              <h2 id="home-work-explained" className="opt1-section__title">
                {home.workExplainedHeading}
              </h2>
            ) : null}
            {home.allProjectsLinkLabel ? (
              <Link href="/work" className={contentLinkClass}>
                {home.allProjectsLinkLabel}
              </Link>
            ) : null}
          </div>
          <div className="work-explained-list">
            {home.featured.map((project) => (
              <WorkExplainedCard
                key={project._id}
                project={project}
                labels={workLabels}
                newTabNote={site.newTabNote}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}

function structuredData(site: Site) {
  const email = site.footerLinks.find((link) => link.href.startsWith('mailto:'))
  const telephone = site.footerLinks.find((link) => link.href.startsWith('tel:'))
  const sameAs = site.footerLinks.map((link) => link.href).filter((href) => href.startsWith('http'))

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    ...(site.siteUrl ? {url: site.siteUrl} : {}),
    ...(site.name ? {name: site.name} : {}),
    ...(email ? {email: email.href.slice('mailto:'.length)} : {}),
    ...(telephone ? {telephone: telephone.href.slice('tel:'.length)} : {}),
    ...(site.personSummary ? {description: site.personSummary} : {}),
    ...(sameAs.length > 0 ? {sameAs} : {}),
  }
}