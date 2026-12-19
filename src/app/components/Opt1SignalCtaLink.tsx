'use client'

import Link from 'next/link'
import {useCallback, type ReactNode} from 'react'

import NewTabNote from '@/app/components/NewTabNote'
import {applyOpt1CtaHoverColors, opt1CtaHoverHandlers} from '@/lib/opt1CtaHover'

type Variant = 'solid' | 'outline'

type Props = {
  href: string
  variant: Variant
  children: ReactNode
  className?: string
  newTabNote?: string
}

function isExternalHref(href: string): boolean {
  return href.startsWith('mailto:') || href.startsWith('http://') || href.startsWith('https://')
}

function opensNewTab(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://')
}

export default function Opt1SignalCtaLink({href, variant, children, className = '', newTabNote}: Props) {
  const roll = useCallback((el: HTMLElement) => {
    applyOpt1CtaHoverColors(el)
  }, [])

  const hover = opt1CtaHoverHandlers(roll)
  const classNames = `opt1-btn opt1-btn--${variant}${className ? ` ${className}` : ''}`

  if (isExternalHref(href)) {
    return (
      <a
        href={href}
        className={classNames}
        {...(opensNewTab(href) ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
        {...hover}
      >
        {children}
        {opensNewTab(href) && newTabNote ? <NewTabNote note={newTabNote} /> : null}
      </a>
    )
  }

  return (
    <Link href={href} className={classNames} {...hover}>
      {children}
    </Link>
  )
}