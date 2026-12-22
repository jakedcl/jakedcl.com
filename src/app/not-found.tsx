import NotFoundScene from '@/app/components/NotFoundScene'
import { SITE_LABELS } from '@/lib/labels'

export default function NotFound() {
  return (
    <NotFoundScene
      title={SITE_LABELS.notFoundTitle}
      body={SITE_LABELS.notFoundBody}
      linkLabel={SITE_LABELS.notFoundLinkLabel}
      hint=""
    />
  )
}
