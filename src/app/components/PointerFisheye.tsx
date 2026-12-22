'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef } from 'react'

import {
  POINTER_FISHEYE_DISP_SCALE,
  startPointerFisheye,
} from '@/lib/pointerFisheye'

/**
 * Mounted only from `(portfolio)/layout`; keep the warp engine alive across client navigations.
 * Off on /photos: the grid canvas and filter cover the full page height, which freezes the
 * browser on a page that tall and defeats lazy loading.
 */
export default function PointerFisheye() {
  const reactId = useId()
  const enabled = usePathname() !== '/photos'
  const filterId = `pointer-fisheye-${reactId.replace(/:/g, '')}`
  const svgRef = useRef<SVGSVGElement>(null)
  const dispCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!enabled) return
    const svg = svgRef.current
    const dispCanvas = dispCanvasRef.current
    if (!svg || !dispCanvas) return

    const filterEl = svg.querySelector('filter')
    const feImage = svg.querySelector('feImage')
    const dispMap = svg.querySelector('feDisplacementMap')
    if (!(filterEl instanceof SVGFilterElement)) return
    if (!(feImage instanceof SVGFEImageElement)) return
    if (!(dispMap instanceof SVGFEDisplacementMapElement)) return

    const gridMount = document.querySelector<HTMLElement>(
      '.portfolio-fisheye-surface',
    )
    const surfaces = Array.from(
      document.querySelectorAll<HTMLElement>('.portfolio-fisheye-filter-target'),
    )
    if (!gridMount || !surfaces.length) return

    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')

    return startPointerFisheye({
      gridMount,
      surfaces,
      filterUrl: `url(#${filterId})`,
      filterEl,
      feImage,
      dispMap,
      dispCanvas,
      fineMq,
      reduceMq,
    })
  }, [enabled, filterId])

  return (
    <>
      <canvas
        ref={dispCanvasRef}
        width={64}
        height={64}
        className="pointer-fisheye-map"
        aria-hidden
      />
      <svg
        ref={svgRef}
        className="pointer-fisheye-defs"
        aria-hidden
        focusable="false"
      >
        <defs>
          <filter
            id={filterId}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1"
            height="1"
            colorInterpolationFilters="sRGB"
          >
            <feImage result="dispMap" preserveAspectRatio="none" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="dispMap"
              scale={POINTER_FISHEYE_DISP_SCALE}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
    </>
  )
}