'use client'

import Link from 'next/link'
import {useCallback, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode} from 'react'

import {pickOpt1CtaHoverColors} from '@/lib/opt1CtaHoverColors'

type Variant = 'solid' | 'outline'

type Props = {
  href: string
  variant: Variant
  children: ReactNode
}

function applyHoverColors(el: HTMLElement) {
  const {fill, text} = pickOpt1CtaHoverColors()
  el.style.setProperty('--opt1-cta-fill', fill)
  el.style.setProperty('--opt1-cta-text', text)
}

function isMailOrExternal(href: string): boolean {
  return href.startsWith('mailto:') || href.startsWith('http://') || href.startsWith('https://')
}

export default function Opt1SignalCtaLink({href, variant, children}: Props) {
  const roll = useCallback((el: HTMLElement) => {
    applyHoverColors(el)
  }, [])

  const onMouseEnter = (e: MouseEvent<HTMLElement>) => {
    roll(e.currentTarget)
  }

  const onFocus = (e: FocusEvent<HTMLElement>) => {
    roll(e.currentTarget)
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    roll(e.currentTarget)
  }

  const className = `opt1-btn opt1-btn--${variant}`

  if (isMailOrExternal(href)) {
    return (
      <a href={href} className={className} onMouseEnter={onMouseEnter} onFocus={onFocus} onPointerDown={onPointerDown}>
        {children}
      </a>
    )
  }

  return (
    <Link href={href} className={className} onMouseEnter={onMouseEnter} onFocus={onFocus} onPointerDown={onPointerDown}>
      {children}
    </Link>
  )
}