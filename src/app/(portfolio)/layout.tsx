import PortfolioSidebar from '@/app/components/PortfolioSidebar'
import PointerFisheye from '@/app/components/PointerFisheye'
import SignalCursorTrail from '@/app/components/SignalCursorTrail'
import WholePagePixelStep from '@/app/components/WholePagePixelStep'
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
      <WholePagePixelStep />
      <div className="portfolio-pixel-step-surface portfolio-opt1 min-h-screen w-full">
        <PortfolioSidebar site={site} navItems={navItems} />
        <div className="portfolio-fisheye-surface portfolio-page-body">
          <div className="portfolio-fisheye-filter-target">{children}</div>
        </div>
      </div>
    </div>
  )
}