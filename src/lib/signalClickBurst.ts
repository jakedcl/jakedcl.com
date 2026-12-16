/**
 * In-control signal color click burst (goo-like soft gradient, palette only).
 * Tuning: duration, selector list, and spawn helper live here.
 */

/** Expand + fade length (ms); keep in sync with `--signal-click-burst-duration` in globals.css. */
export const SIGNAL_CLICK_BURST_DURATION_MS = 550

/** Portfolio controls that spawn a clipped burst (site chrome). */
export const SIGNAL_CLICK_BURST_SELECTOR = [
  '.opt1-btn',
  '.portfolio-action-btn',
  '.section-nav-link',
  '.sidebar-bar-nav__item',
  '.sidebar-brand',
  '.mobile-menu-btn',
  '.work-project-list__link',
  'a.work-explained-card__media',
  '.work-explained-card__links a',
  '.footer-marquee__link',
  '.home-contact-links a',
  '.sidebar-contact a',
  'a.content-link',
  'button.content-link',
  '.photo-lightbox__icon-btn',
  '.work-project-gallery__main-btn',
  'a.portfolio-stretched-link',
  '.portfolio-stretched-link-host',
  '.intro-name-link',
].join(', ')

const REDUCE_MQ = '(prefers-reduced-motion: reduce)'

function wantsReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(REDUCE_MQ).matches
}

export function findSignalClickBurstHost(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null
  const host = target.closest<HTMLElement>(SIGNAL_CLICK_BURST_SELECTOR)
  if (!host) return null
  if (host.closest('[data-signal-burst="off"]')) return null
  if (host.matches(':disabled') || host.getAttribute('aria-disabled') === 'true') return null
  return host
}

export function spawnSignalClickBurst(host: HTMLElement, localX: number, localY: number): void {
  if (wantsReducedMotion()) return

  host.classList.add('signal-burst-host--playing')
  const burst = document.createElement('span')
  burst.className = 'signal-click-burst'
  burst.setAttribute('aria-hidden', 'true')
  burst.style.setProperty('--burst-x', `${localX}px`)
  burst.style.setProperty('--burst-y', `${localY}px`)

  host.prepend(burst)

  const cleanup = () => {
    burst.remove()
    if (!host.querySelector('.signal-click-burst')) {
      host.classList.remove('signal-burst-host--playing')
    }
  }

  burst.addEventListener('animationend', cleanup, {once: true})
  window.setTimeout(cleanup, SIGNAL_CLICK_BURST_DURATION_MS + 120)
}

export function burstLocalCenter(host: HTMLElement): {x: number; y: number} {
  const w = host.offsetWidth
  const h = host.offsetHeight
  return {x: w / 2, y: h / 2}
}

export function burstLocalFromPointer(host: HTMLElement, clientX: number, clientY: number): {x: number; y: number} {
  const rect = host.getBoundingClientRect()
  return {x: clientX - rect.left, y: clientY - rect.top}
}