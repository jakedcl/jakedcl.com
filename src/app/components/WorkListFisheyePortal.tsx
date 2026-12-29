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
 * Height the list needs for its own content. Not `offsetHeight`: the list stretches to fill the
 * slot, so feeding that back into the slot size would lock in whatever height came first.
 */
function contentHeight(list: Element | null | undefined): number {
  const last = list?.lastElementChild
  if (!list || !last) return 0
  const paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) || 0
  return Math.ceil(
    last.getBoundingClientRect().bottom - list.getBoundingClientRect().top + paddingBottom,
  )
}

function workListUsesIndependentScroll() {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches
}

/**
 * Renders the Work project list outside `.portfolio-fisheye-filter-target` while
 * keeping layout space in `.work-shell`, so pointer fisheye displacement does
 * not open gaps at the list's left edge during click ripples.
 */
export default function WorkListFisheyePortal({children, spacerClassName}: Props) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const [mount, setMount] = useState<HTMLElement | null>(null)
  const [box, setBox] = useState<{
    top: number
    left: number
    width: number
    minHeight: number
    height?: number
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
    if (!anchor || !surface) return

    // Until the slot has its real width, the text wraps at 1px and its height means nothing.
    // The ResizeObserver calls back once the width is applied.
    const independentScroll = workListUsesIndependentScroll()
    if (!independentScroll) {
      const listHeight = boxRef.current ? contentHeight(slotRef.current?.firstElementChild) : 0
      if (listHeight > 0) anchor.style.minHeight = `${listHeight}px`
    } else {
      anchor.style.minHeight = ''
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
    const surfaceRect = surface.getBoundingClientRect()
    const columnHeight = independentScroll
      ? anchorRect.height
      : Math.max(anchorRect.height, shellHeight)
    const next = {
      top: anchorRect.top - surfaceRect.top + surface.scrollTop,
      left: anchorRect.left - surfaceRect.left + surface.scrollLeft,
      width: anchorRect.width,
      minHeight: columnHeight,
      height: independentScroll ? columnHeight : undefined,
    }
    const prev = boxRef.current
    if (
      prev &&
      prev.top === next.top &&
      prev.left === next.left &&
      prev.width === next.width &&
      prev.minHeight === next.minHeight &&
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
    const list = slotRef.current?.firstElementChild
    if (list) ro.observe(list)
    if (list?.lastElementChild) ro.observe(list.lastElementChild)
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
              ref={slotRef}
              className="work-list-fisheye-slot"
              style={
                box
                  ? {
                      top: box.top,
                      left: box.left,
                      width: box.width,
                      minHeight: box.minHeight,
                      ...(box.height != null ? {height: box.height, maxHeight: box.height} : {}),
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