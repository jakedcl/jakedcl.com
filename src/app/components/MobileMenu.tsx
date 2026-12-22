'use client'

import {createContext, useContext, useId, useMemo, useState, type ReactNode} from 'react'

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

/** The net globe and menu lines as one button. Narrow screens only (see `.globe-menu-btn`). */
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
      <svg viewBox="0 0 18 16" fill="none" aria-hidden className="globe-menu-btn__lines">
        <path d="M1 2h16M1 8h16M1 14h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  )
}
