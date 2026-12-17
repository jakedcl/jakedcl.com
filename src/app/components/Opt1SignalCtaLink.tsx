'use client'

import Link from 'next/link'
import {useCallback, type ReactNode} from 'react'

import {applyOpt1CtaHoverColors, opt1CtaHoverHandlers} from '@/lib/opt1CtaHover'

type Variant = 'solid' | 'outline'

type Props = {
  href: string
  variant: Variant
  children: ReactNode
}

function isMailOrExternal(href: string): boolean {
  return href.startsWith('mailto:') || href.startsWith('http://') || href.startsWith('https://')
}

export default function Opt1SignalCtaLink({href, variant, children}: Props) {
  const roll = useCallback((el: HTMLElement) => {
    applyOpt1CtaHoverColors(el)
  }, [])

  const hover = opt1CtaHoverHandlers(roll)
  const className = `opt1-btn opt1-btn--${variant}`

  if (isMailOrExternal(href)) {
    return (
      <a href={href} className={className} {...hover}>
        {children}
      </a>
    )
  }

  return (
    <Link href={href} className={className} {...hover}>
      {children}
    </Link>
  )
}