import Footer from '@/app/components/Footer'
import PortfolioChrome from '@/app/components/PortfolioChrome'
import { getSite } from '@/lib/content'
import { portfolioSpaceMainTop } from '@/lib/portfolioUi'
import { sectionNavItems } from '@/lib/sections'

export const revalidate = 60

export default async function PortfolioLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const site = await getSite()

  return (
    <div className="portfolio-shell min-h-screen bg-background text-ink">
      <main
        className={`portfolio-main ${portfolioSpaceMainTop} mx-auto w-full max-w-2xl px-5`}
      >
        <PortfolioChrome
          heroTitle={site.bigTitle}
          navItems={sectionNavItems(site.nav, site.photosNavLabel)}
          navAriaLabel={site.navAriaLabel}
        >
          <div className="portfolio-page-stack flex flex-col">
            {children}
            <Footer links={site.footerLinks} newTabNote={site.newTabNote} />
          </div>
        </PortfolioChrome>
      </main>
    </div>
  )
}
