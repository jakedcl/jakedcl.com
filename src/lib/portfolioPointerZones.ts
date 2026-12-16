/** Desktop sidebar vs main-column pointer regions (portfolio shell). */

export function portfolioSidebarElement(): HTMLElement | null {
  const el = document.querySelector('.portfolio-sidebar')
  return el instanceof HTMLElement ? el : null
}

function openSidebarDrawer(): HTMLElement | null {
  const el = document.querySelector('.sidebar-drawer')
  if (!(el instanceof HTMLElement)) return null
  if (el.getAttribute('aria-hidden') === 'false') return el
  return null
}

export function isPointInSidebarRail(clientX: number, clientY: number): boolean {
  for (const el of [portfolioSidebarElement(), openSidebarDrawer()]) {
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue
    if (
      clientX >= r.left &&
      clientX <= r.right &&
      clientY >= r.top &&
      clientY <= r.bottom
    ) {
      return true
    }
  }
  return false
}

export function isPointInFisheyeMain(
  clientX: number,
  clientY: number,
  surface: HTMLElement,
): boolean {
  if (isPointInSidebarRail(clientX, clientY)) return false
  const r = surface.getBoundingClientRect()
  if (r.width <= 0 || r.height <= 0) return false
  return (
    clientX >= r.left &&
    clientX <= r.right &&
    clientY >= r.top &&
    clientY <= r.bottom
  )
}

/** Four-color canvas burst on real buttons (main column + sidebar). */
export function isSignalButtonBurstTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return !!target.closest(
    'button, [role="button"], .opt1-btn, .portfolio-action-btn, input[type="button"], input[type="submit"]',
  )
}