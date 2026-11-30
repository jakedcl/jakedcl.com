import { getSite } from '@/lib/content'

import TabGlobe from './TabGlobe'

export default async function TabGlobeMount() {
  const site = await getSite()
  return (
    <TabGlobe
      faviconAssetUrl={site.faviconUrl}
      awayTabTitle={site.awayTabTitle}
    />
  )
}