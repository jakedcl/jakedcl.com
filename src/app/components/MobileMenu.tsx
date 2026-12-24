'use client'

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import HeaderGlobe from '@/app/components/HeaderGlobe'

type MobileMenuState = {
  open: boolean
  setOpen: (open: boolean) => void
  dialogId: string
}

const MobileMenuContext = createContext<MobileMenuState | null>(null)

/** Shares the drawer's open state between the sidebar and the button in the homepage hero. */
export function MobileMenuProvider({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(false)
  const dialogId = useId()
  const value = useMemo(() => ({open, setOpen, dialogId}), [open, dialogId])
  return <MobileMenuContext value={value}>{children}</MobileMenuContext>
}

export function useMobileMenu(): MobileMenuState {
  const menu = useContext(MobileMenuContext)
  if (!menu) throw new Error('useMobileMenu needs a MobileMenuProvider')
  return menu
}

/** Black three-line icon for inner-page top bars; toggles the drawer open and closed. */
export function HamburgerMenuButton({
  openLabel,
  closeLabel,
  onOpen,
}: {
  openLabel: string
  closeLabel: string
  /** Runs when the drawer opens from this button (not when it closes). */
  onOpen?: () => void
}) {
  const {open, setOpen, dialogId} = useMobileMenu()

  return (
    <button
      type="button"
      className="mobile-menu-btn"
      aria-label={open ? closeLabel : openLabel}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={dialogId}
      onClick={() => {
        if (!open) onOpen?.()
        setOpen(!open)
      }}
    >
      <svg
        className="mobile-menu-btn__lines"
        width="22"
        height="16"
        viewBox="0 0 22 16"
        aria-hidden
      >
        <path d="M0 1.25h22M0 8h22M0 14.75h22" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  )
}

/** The net globe as the menu button; `GlobeCloseButton` takes its place while the menu is open. Narrow screens only (see `.globe-menu-btn`). */
export function GlobeMenuButton({
  label,
  zap = false,
  zapDelaySeconds = 0,
}: {
  label: string
  zap?: boolean
  zapDelaySeconds?: number
}) {
  const {open, setOpen, dialogId} = useMobileMenu()
  const [taps, setTaps] = useState(0)

  return (
    <button
      type="button"
      className="globe-menu-btn"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={dialogId}
      onClick={() => {
        setTaps((count) => count + 1)
        setOpen(true)
      }}
    >
      <HeaderGlobe zap={zap} zapDelaySeconds={zapDelaySeconds} spinBurst={taps} />
    </button>
  )
}

/**
 * The same globe above the open menu, exactly where the button that opened it sits on screen.
 * That button may be inside the page (homepage hero), which can never paint above the menu.
 */
export function GlobeCloseButton({label}: {label: string}) {
  const {setOpen, dialogId} = useMobileMenu()
  const ref = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const place = () => {
      const opener = document.querySelector(`button[aria-controls="${dialogId}"]`)
      if (!ref.current || !opener) return
      const {top, left} = opener.getBoundingClientRect()
      ref.current.style.top = `${top}px`
      ref.current.style.left = `${left}px`
    }
    place()
    ref.current?.focus({preventScroll: true})
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, {passive: true})
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
    }
  }, [dialogId])

  return (
    <button
      ref={ref}
      type="button"
      className="globe-menu-btn globe-menu-btn--close"
      aria-label={label}
      onClick={() => setOpen(false)}
    >
      <HeaderGlobe zap={false} zapDelaySeconds={0} spinBurst={1} />
    </button>
  )
}
