import type { CSSProperties } from 'react'
import Image from 'next/image'

import type { Link } from '@/lib/content'
import { portfolioSpaceFooter } from '@/lib/portfolioUi'

import NewTabNote from './NewTabNote'

const MARK_WIDTH = 270
const MARK_HEIGHT = 191

// Technical constants for the marquee: how wide a set of links should be at least so the
// strip has no gap on a wide window, and how fast it runs.
// The by-dcldev mark counts as about this many em of width in each set.
const MARK_EM = 6
const SIGNAL = ['var(--signal-yellow)', 'var(--signal-blue)', 'var(--signal-red)', 'var(--signal-green)']
const COVER_PX = 2800
const EM_PER_CHAR = 0.62
const EM_PER_GAP = 2.2
const MIN_FONT_PX = 16
const SPEED_PX_PER_S = 55

/**
 * Footer links from Site-wide in Studio, as one long strip that runs across the window.
 * The first copy is real (keyboard-focusable once each); the repeats are hidden from
 * screen readers and the tab order. Hover or focus stops it; reduced motion stops it for
 * good and shows the links in a wrapped row. The dcldev mark (site chrome, always shown) is the last item of each set.
 */
export default function Footer({
  links,
  newTabNote,
}: {
  links: Link[]
  newTabNote: string
}) {
  const setEm =
    links.reduce((sum, link) => sum + link.label.length * EM_PER_CHAR + EM_PER_GAP, 0) +
    MARK_EM +
    EM_PER_GAP
  const sets = Math.max(1, Math.ceil(COVER_PX / Math.max(1, setEm * MIN_FONT_PX)))
  const duration = Math.max(20, Math.round((sets * setEm * 24) / SPEED_PX_PER_S))

  const renderSet = (key: string, real: boolean) => (
    <ul
      key={key}
      className="footer-marquee__set"
      {...(real ? {} : { 'aria-hidden': true })}
    >
      {links.map((link, i) => {
        const external = link.href.startsWith('http')
        return (
          <li key={link._key ?? link.href} className="footer-marquee__item">
            <a
              href={link.href}
              className={i % 2 ? 'footer-marquee__link footer-marquee__link--outline' : 'footer-marquee__link'}
              style={{ '--marquee-hover': SIGNAL[i % SIGNAL.length] } as CSSProperties}
              tabIndex={real ? undefined : -1}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {link.label}
              {external && real ? <NewTabNote note={newTabNote} /> : null}
            </a>
            <span
              className="footer-marquee__star"
              aria-hidden
              style={{ color: SIGNAL[(i + 1) % SIGNAL.length] }}
            >
              ★
            </span>
          </li>
        )
      })}
      <li className="footer-marquee__item">
        <a
          href="https://dcldev.com"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-marquee__mark"
          tabIndex={real ? undefined : -1}
        >
          <Image
            src="/by-dcldev.png"
            alt={real ? 'by dcldev' : ''}
            width={MARK_WIDTH}
            height={MARK_HEIGHT}
            className="footer-marquee__mark-img"
          />
        </a>
        <span
          className="footer-marquee__star"
          aria-hidden
          style={{ color: SIGNAL[links.length % SIGNAL.length] }}
        >
          ★
        </span>
      </li>
    </ul>
  )

  return (
    <footer className={`site-footer ${portfolioSpaceFooter}`}>
      <div className="footer-marquee">
        <div
          className="footer-marquee__row"
          style={{ '--marquee-duration': `${duration}s` } as CSSProperties}
        >
          <div className="footer-marquee__group">
            {Array.from({ length: sets }, (_, n) => renderSet(`a${n}`, n === 0))}
          </div>
          <div className="footer-marquee__group footer-marquee__group--repeat" aria-hidden>
            {Array.from({ length: sets }, (_, n) => renderSet(`b${n}`, false))}
          </div>
        </div>
      </div>
    </footer>
  )
}
