import {pickOpt1CtaHoverColors} from '@/lib/opt1CtaHoverColors'
import type {FocusEvent, MouseEvent, PointerEvent} from 'react'

export function applyOpt1CtaHoverColors(el: HTMLElement) {
  const {fill, text} = pickOpt1CtaHoverColors()
  el.style.setProperty('--opt1-cta-fill', fill)
  el.style.setProperty('--opt1-cta-text', text)
}

export function opt1CtaHoverHandlers(roll: (el: HTMLElement) => void) {
  return {
    onMouseEnter: (e: MouseEvent<HTMLElement>) => roll(e.currentTarget),
    onFocus: (e: FocusEvent<HTMLElement>) => roll(e.currentTarget),
    onPointerDown: (e: PointerEvent<HTMLElement>) => roll(e.currentTarget),
  }
}