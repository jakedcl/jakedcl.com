'use client'

import {useCallback, type ButtonHTMLAttributes, type ReactNode} from 'react'

import {applyOpt1CtaHoverColors, opt1CtaHoverHandlers} from '@/lib/opt1CtaHover'

type Variant = 'solid' | 'outline'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  variant: Variant
  children: ReactNode
}

export default function Opt1SignalCtaButton({variant, children, type = 'button', ...rest}: Props) {
  const roll = useCallback((el: HTMLElement) => {
    applyOpt1CtaHoverColors(el)
  }, [])

  const className = `opt1-btn opt1-btn--${variant}`

  return (
    <button type={type} className={className} {...opt1CtaHoverHandlers(roll)} {...rest}>
      {children}
    </button>
  )
}