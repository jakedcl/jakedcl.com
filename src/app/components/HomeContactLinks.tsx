import { homeContactLinks, type Link } from '@/lib/content'
import { contentLinkClass } from '@/lib/contentLink'
import { portfolioMeta, portfolioSpaceRole } from '@/lib/portfolioUi'

import NewTabNote from './NewTabNote'

/** Phone, email, and GitHub from Site-wide footer links — shown under the menu on /. */
export default function HomeContactLinks({
  links,
  newTabNote,
}: {
  links: Link[]
  newTabNote: string
}) {
  const items = homeContactLinks(links)
  if (items.length === 0) return null

  return (
    <ul
      className={`home-contact-links ${portfolioMeta} ${portfolioSpaceRole} flex max-w-full flex-wrap items-baseline gap-x-3 gap-y-1`}
    >
      {items.map((link) => {
        const external = link.href.startsWith('http')
        return (
          <li key={link._key ?? link.href}>
            <a
              href={link.href}
              className={contentLinkClass}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {link.label}
              {external ? <NewTabNote note={newTabNote} /> : null}
            </a>
          </li>
        )
      })}
    </ul>
  )
}