'use client'

import {useEffect, useRef, type CSSProperties, type ElementType, type ReactNode} from 'react'

import useReducedMotion from './useReducedMotion'

type Props<T extends ElementType> = {
  as?: T
  children: ReactNode
  className?: string
  /** Stagger scroll-in; ignored when reduced motion is on. */
  delayMs?: number
}

const IO_ROOT_MARGIN = '0px 0px -4% 0px'
const IO_THRESHOLD = 0.08

function scrollRootFor(el: HTMLElement): Element | null {
  let node: HTMLElement | null = el.parentElement
  while (node) {
    const {overflowY} = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') return node
    node = node.parentElement
  }
  return null
}

function intersectsVisibleRegion(el: HTMLElement, root: Element | null) {
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  if (!root) {
    const viewportBottom = window.innerHeight * (1 - 0.04)
    return rect.top < viewportBottom && rect.bottom > 0
  }
  const bounds = root.getBoundingClientRect()
  const bottomInset = bounds.height * 0.04
  return rect.top < bounds.bottom - bottomInset && rect.bottom > bounds.top
}

/**
 * Fades/slides project rows in once they enter the viewport. Hover styles live in CSS
 * on the same node. With reduced motion, shows the final state immediately.
 */
export default function ProjectMotion<T extends ElementType = 'div'>({
  as,
  children,
  className,
  delayMs = 0,
}: Props<T>) {
  const Tag = (as ?? 'div') as ElementType
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (reduced) {
      el.classList.add('project-motion--in')
      return
    }

    let done = false
    const reveal = () => {
      if (done) return
      done = true
      el.classList.add('project-motion--in')
    }

    const scrollRoot = scrollRootFor(el)

    const tryReveal = () => {
      if (done) return false
      if (intersectsVisibleRegion(el, scrollRoot)) {
        reveal()
        return true
      }
      return false
    }

    el.classList.add('project-motion--watch')

    if (intersectsVisibleRegion(el, scrollRoot)) {
      const introFrame = window.requestAnimationFrame(() => reveal())
      return () => {
        done = true
        window.cancelAnimationFrame(introFrame)
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) reveal()
      },
      {
        root: scrollRoot,
        rootMargin: IO_ROOT_MARGIN,
        threshold: IO_THRESHOLD,
      },
    )
    observer.observe(el)

    const onMotion = () => {
      tryReveal()
    }
    window.addEventListener('scroll', onMotion, {passive: true, capture: true})
    scrollRoot?.addEventListener('scroll', onMotion, {passive: true})
    window.addEventListener('resize', onMotion, {passive: true})

    const layoutTimers = [0, 80, 240, 600].map((ms) =>
      window.setTimeout(() => {
        tryReveal()
      }, ms),
    )
    const raf = window.requestAnimationFrame(() => {
      tryReveal()
      window.requestAnimationFrame(() => tryReveal())
    })

    return () => {
      done = true
      observer.disconnect()
      window.removeEventListener('scroll', onMotion, true)
      scrollRoot?.removeEventListener('scroll', onMotion)
      window.removeEventListener('resize', onMotion)
      layoutTimers.forEach((id) => window.clearTimeout(id))
      window.cancelAnimationFrame(raf)
    }
  }, [reduced])

  const style: CSSProperties | undefined =
    delayMs > 0 ? ({'--project-motion-delay': `${delayMs}ms`} as CSSProperties) : undefined

  return (
    <Tag ref={ref} className={`project-motion${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </Tag>
  )
}