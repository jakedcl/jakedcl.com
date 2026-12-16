import PortfolioSidebar from '@/app/components/PortfolioSidebar'
import PointerFisheye from '@/app/components/PointerFisheye'
import SignalClickBurst from '@/app/components/SignalClickBurst'
import SignalCursorTrail from '@/app/components/SignalCursorTrail'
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
    <div className="portfolio-shell portfolio-opt1 min-h-screen bg-background text-ink">
      <SignalCursorTrail />
      <SignalClickBurst />
      <PointerFisheye />
      <PortfolioSidebar site={site} navItems={navItems} />
      <div className="portfolio-fisheye-surface portfolio-page-body">{children}</div>
    </div>
  )
}