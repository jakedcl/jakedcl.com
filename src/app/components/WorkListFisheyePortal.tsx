'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {createPortal} from 'react-dom'

type Props = {
  children: ReactNode
  spacerClassName: string
}

/**
 * Renders the Work project list outside `.portfolio-fisheye-filter-target` while
 * keeping layout space in `.work-shell`, so pointer fisheye displacement does
 * not open gaps at the list's left edge during click ripples.
 */
export default function WorkListFisheyePortal({children, spacerClassName}: Props) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [mount, setMount] = useState<HTMLElement | null>(null)
  const [box, setBox] = useState<{
    top: number
    left: number
    width: number
    height: number
  } | null>(null)
  const boxRef = useRef<typeof box>(null)

  useEffect(() => {
    const surface = document.querySelector<HTMLElement>('.portfolio-fisheye-surface')
    if (!surface) return
    let layer = surface.querySelector<HTMLElement>('[data-work-list-fisheye-layer]')
    if (!layer) {
      layer = document.createElement('div')
      layer.dataset.workListFisheyeLayer = ''
      layer.className = 'work-list-fisheye-layer'
      surface.appendChild(layer)
    }
    const id = window.requestAnimationFrame(() => setMount(layer))
    return () => window.cancelAnimationFrame(id)
  }, [])

  const sync = useCallback(() => {
    const anchor = anchorRef.current
    const surface = document.querySelector<HTMLElement>('.portfolio-fisheye-surface')
    const list = document.querySelector<HTMLElement>(
      '.work-list-fisheye-slot .work-project-list',
    )
    if (!anchor || !surface) return

    if (list && list.offsetHeight > 0) {
      anchor.style.minHeight = `${list.offsetHeight}px`
    }

    const anchorRect = anchor.getBoundingClientRect()
    if (anchorRect.width <= 0 && anchorRect.height <= 0) {
      if (boxRef.current !== null) {
        boxRef.current = null
        setBox(null)
      }
      return
    }

    const shell = anchor.closest('.work-shell')
    const shellHeight = shell?.getBoundingClientRect().height ?? 0
    const slotHeight = Math.max(anchorRect.height, list?.offsetHeight ?? 0, shellHeight)
    const surfaceRect = surface.getBoundingClientRect()
    const next = {
      top: anchorRect.top - surfaceRect.top + surface.scrollTop,
      left: anchorRect.left - surfaceRect.left + surface.scrollLeft,
      width: anchorRect.width,
      height: slotHeight,
    }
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
    setBox(next)
  }, [])

  useEffect(() => {
    if (!mount) return
    sync()
    const onLayout = () => sync()
    window.addEventListener('resize', onLayout)
    window.addEventListener('scroll', onLayout, true)
    const ro = new ResizeObserver(onLayout)
    const anchor = anchorRef.current
    if (anchor) ro.observe(anchor)
    const shell = anchor?.closest('.work-shell')
    if (shell) ro.observe(shell)
    const detail = shell?.querySelector('.work-detail')
    if (detail) ro.observe(detail)
    const list = document.querySelector('.work-list-fisheye-slot .work-project-list')
    if (list) ro.observe(list)
    return () => {
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
      ro.disconnect()
    }
  }, [mount, sync])

  return (
    <>
      <div ref={anchorRef} className={spacerClassName} aria-hidden />
      {mount
        ? createPortal(
            <div
              className="work-list-fisheye-slot"
              style={
                box
                  ? {
                      top: box.top,
                      left: box.left,
                      width: box.width,
                      height: box.height,
                    }
                  : {visibility: 'hidden', top: 0, left: 0, width: 1, height: 1}
              }
            >
              {children}
            </div>,
            mount,
          )
        : null}
    </>
  )
}