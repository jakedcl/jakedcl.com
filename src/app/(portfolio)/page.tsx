import Link from 'next/link'

import LoadError, {PAGE_LOAD_ERROR} from '@/app/components/LoadError'
import GithubMark from '@/app/components/GithubMark'
import HomeHeroTitle from '@/app/components/HomeHeroTitle'
import Opt1SignalCtaLink from '@/app/components/Opt1SignalCtaLink'
import WorkExplainedCard from '@/app/components/WorkExplainedCard'
import HomeContactCta from '@/app/components/HomeContactCta'
import {
  getHome,
  getSite,
  githubProfileHref,
  homeHeroLede,
  homeHeroName,
  type Site,
} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'
import {WORK_LABELS} from '@/lib/labels'
import {serializeJsonLd} from '@/lib/safeWeb'

export const revalidate = 60

export default async function HomePage() {
  const [site, home] = await Promise.all([getSite(), getHome()])

  const heroLede = homeHeroLede(site.tagline, site.shortBio)
  const githubHref = githubProfileHref(site.footerLinks)

  const heroName = homeHeroName(site.name)

  const showHero =
    heroName ||
    heroLede ||
    home.emailMeLabel ||
    home.seeWorkLabel ||
    githubHref

  return (
    <main className="opt1-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: serializeJsonLd(structuredData(site))}}
      />

      {site.loadError || home.loadError ? <LoadError>{PAGE_LOAD_ERROR}</LoadError> : null}

      {showHero ? (
        <header className="opt1-hero">
          {heroName ? <HomeHeroTitle title={heroName} menuLabel={site.menuOpenLabel} /> : null}
          {heroLede ? <p className="opt1-hero__lede">{heroLede}</p> : null}
          {home.emailMeLabel || home.seeWorkLabel || githubHref ? (
            <div className="opt1-hero__actions">
              {home.emailMeLabel ? (
                <HomeContactCta
                  buttonLabel={home.emailMeLabel}
                  modalTitle={home.contactForm.modalTitle}
                  formLabels={home.contactForm}
                />
              ) : null}
              {home.seeWorkLabel ? (
                <Opt1SignalCtaLink href="/work" variant="outline">
                  {home.seeWorkLabel}
                </Opt1SignalCtaLink>
              ) : null}
              {githubHref ? (
                <Opt1SignalCtaLink
                  href={githubHref}
                  variant="outline"
                  className="opt1-btn--with-leading-icon opt1-hero__github-cta"
                  newTabNote={site.newTabNote}
                >
                  <GithubMark />
                  {home.githubLabel}
                </Opt1SignalCtaLink>
              ) : null}
            </div>
          ) : null}
        </header>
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
                labels={WORK_LABELS}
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
    ...(site.shortBio ? {description: site.shortBio} : {}),
    ...(sameAs.length > 0 ? {sameAs} : {}),
  }
}