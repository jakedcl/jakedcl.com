import {MobileMenuProvider} from '@/app/components/MobileMenu'
import PortfolioSidebar from '@/app/components/PortfolioSidebar'
import PointerFisheye from '@/app/components/PointerFisheye'
import SignalCursorTrail from '@/app/components/SignalCursorTrail'
import FilmGrainOverlay from '@/app/components/FilmGrainOverlay'
import {getSite} from '@/lib/content'
import {sectionNavItems} from '@/lib/sections'

export const revalidate = 60

export default async function PortfolioLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const site = await getSite()
  const navItems = sectionNavItems(site, site.nav, site.photosNavLabel)

  return (
    <div className="portfolio-shell min-h-screen bg-background text-ink">
      <SignalCursorTrail />
      <PointerFisheye />
      <FilmGrainOverlay />
      <div className="portfolio-opt1 min-h-screen w-full">
        <MobileMenuProvider>
          <PortfolioSidebar site={site} navItems={navItems} />
          <div className="portfolio-fisheye-surface portfolio-page-body">
            <div className="portfolio-fisheye-filter-target">{children}</div>
          </div>
        </MobileMenuProvider>
      </div>
    </div>
  )
}