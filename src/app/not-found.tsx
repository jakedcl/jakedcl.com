import NotFoundScene from '@/app/components/NotFoundScene'
import { getSite } from '@/lib/content'

// Text comes from Studio > Site-wide > “Page not found” page.
export default async function NotFound() {
  const site = await getSite()
  return (
    <NotFoundScene
      title={site.notFoundTitle}
      body={site.notFoundBody}
      linkLabel={site.notFoundLinkLabel}
      hint={site.notFoundHint}
    />
  )
}
