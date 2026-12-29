'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {createPortal} from 'react-dom'

type Box = {top: number; left: number; width: number; height: number}

type Props = {
  children: ReactNode
  /** Reserved space in the document flow (e.g. aspect-ratio box). */
  placeholder: ReactNode
}

function scrollContainersFor(el: Element | null): Element[] {
  const out: Element[] = []
  let node: Element | null = el?.parentElement ?? null
  while (node) {
    const style = getComputedStyle(node)
    const oy = style.overflowY
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && node.scrollHeight > node.clientHeight + 1) {
      out.push(node)
    }
    node = node.parentElement
  }
  return out
}

function applyBox(slot: HTMLElement, box: Box) {
  slot.style.top = `${box.top}px`
  slot.style.left = `${box.left}px`
  slot.style.width = `${box.width}px`
  slot.style.height = `${box.height}px`
  slot.style.visibility = box.width > 0 && box.height > 0 ? 'visible' : 'hidden'
}

/**
 * Renders demo media outside `.portfolio-fisheye-filter-target` while
 * keeping the same layout position, so video/iframe repaints do not re-run the
 * pointer fisheye filter every frame.
 */
export default function DemoFisheyeEscape({children, placeholder}: Props) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<Box | null>(null)
  const rafRef = useRef<number | null>(null)
  const [mount, setMount] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const surface = document.querySelector<HTMLElement>('.portfolio-fisheye-surface')
    if (!surface) return
    let layer = surface.querySelector<HTMLElement>('[data-demo-fisheye-escape-layer]')
    if (!layer) {
      layer = document.createElement('div')
      layer.dataset.demoFisheyeEscapeLayer = ''
      layer.className = 'demo-fisheye-escape-layer'
      surface.appendChild(layer)
    }
    const id = window.requestAnimationFrame(() => setMount(layer))
    return () => window.cancelAnimationFrame(id)
  }, [])

  const measure = useCallback((): Box | null => {
    const anchor = anchorRef.current
    const surface = document.querySelector<HTMLElement>('.portfolio-fisheye-surface')
    if (!anchor || !surface) return null
    const anchorRect = anchor.getBoundingClientRect()
    if (anchorRect.width <= 0 || anchorRect.height <= 0) return null
    const surfaceRect = surface.getBoundingClientRect()
    return {
      top: anchorRect.top - surfaceRect.top + surface.scrollTop,
      left: anchorRect.left - surfaceRect.left + surface.scrollLeft,
      width: anchorRect.width,
      height: anchorRect.height,
    }
  }, [])

  const sync = useCallback(() => {
    const slot = slotRef.current
    const next = measure()
    if (!slot || !next) return
    const prev = boxRef.current
    if (
      prev &&
      prev.top === next.top &&
      prev.left === next.left &&
      prev.width === next.width &&
      prev.height === next.height
    ) {
      return
    }
    boxRef.current = next
    applyBox(slot, next)
  }, [measure])

  const scheduleSync = useCallback(() => {
    if (rafRef.current != null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      sync()
    })
  }, [sync])

  useEffect(() => {
    if (!mount) return
    sync()
    const onLayout = () => scheduleSync()
    window.addEventListener('resize', onLayout)
    window.addEventListener('scroll', onLayout, {capture: true, passive: true})
    const ro = new ResizeObserver(onLayout)
    const anchor = anchorRef.current
    const scrollers = anchor ? scrollContainersFor(anchor) : []
    if (anchor) {
      ro.observe(anchor)
      for (const scroller of scrollers) {
        scroller.addEventListener('scroll', onLayout, {passive: true})
      }
    }
    return () => {
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
      ro.disconnect()
      for (const scroller of scrollers) {
        scroller.removeEventListener('scroll', onLayout)
      }
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [mount, scheduleSync, sync])

  return (
    <>
      <div ref={anchorRef} className="demo-fisheye-escape-anchor">
        {placeholder}
      </div>
      {mount
        ? createPortal(
            <div
              ref={slotRef}
              className="demo-fisheye-escape-slot"
              style={{visibility: 'hidden', top: 0, left: 0, width: 0, height: 0}}
            >
              {children}
            </div>,
            mount,
          )
        : null}
    </>
  )
}