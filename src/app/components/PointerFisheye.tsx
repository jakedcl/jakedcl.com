'use client'

import { useEffect, useId, useRef } from 'react'
import { usePathname } from 'next/navigation'

import {
  POINTER_FISHEYE_DISP_SCALE,
  startPointerFisheye,
} from '@/lib/pointerFisheye'

function isExcludedPath(pathname: string): boolean {
  return pathname.startsWith('/studio') || pathname.startsWith('/admin')
}

export default function PointerFisheye() {
  const pathname = usePathname()
  const reactId = useId()
  const filterId = `pointer-fisheye-${reactId.replace(/:/g, '')}`
  const svgRef = useRef<SVGSVGElement>(null)
  const dispCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (isExcludedPath(pathname)) return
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
  }, [pathname, filterId])

  if (isExcludedPath(pathname)) return null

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