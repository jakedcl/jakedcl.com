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
  /** Reserved space in the document flow (e.g. aspect-ratio box). */
  placeholder: ReactNode
}

/**
 * Renders demo media outside `.portfolio-fisheye-filter-target` while
 * keeping the same layout position, so video/iframe repaints do not re-run the
 * pointer fisheye filter every frame.
 */
export default function DemoFisheyeEscape({children, placeholder}: Props) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [mount, setMount] = useState<HTMLElement | null>(null)
  const [box, setBox] = useState<{top: number; left: number; width: number; height: number} | null>(
    null,
  )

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

  const sync = useCallback(() => {
    const anchor = anchorRef.current
    const surface = document.querySelector<HTMLElement>('.portfolio-fisheye-surface')
    if (!anchor || !surface) return
    const anchorRect = anchor.getBoundingClientRect()
    const surfaceRect = surface.getBoundingClientRect()
    setBox({
      top: anchorRect.top - surfaceRect.top + surface.scrollTop,
      left: anchorRect.left - surfaceRect.left + surface.scrollLeft,
      width: anchorRect.width,
      height: anchorRect.height,
    })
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
    return () => {
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
      ro.disconnect()
    }
  }, [mount, sync, children])

  return (
    <>
      <div ref={anchorRef} className="demo-fisheye-escape-anchor">
        {placeholder}
      </div>
      {mount && box
        ? createPortal(
            <div
              className="demo-fisheye-escape-slot"
              style={{
                top: box.top,
                left: box.left,
                width: box.width,
                height: box.height,
              }}
            >
              {children}
            </div>,
            mount,
          )
        : null}
    </>
  )
}