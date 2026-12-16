'use client'

import { useEffect, useId, useRef } from 'react'
import { usePathname } from 'next/navigation'

import {
  WHOLE_PAGE_PIXEL_STEP,
  alphaStepsTable,
  gridPhaseForSurface,
} from '@/lib/wholePagePixelStep'

function isExcludedPath(pathname: string): boolean {
  return pathname.startsWith('/studio') || pathname.startsWith('/admin')
}

export default function WholePagePixelStep() {
  const pathname = usePathname()
  const reactId = useId()
  const filterId = `whole-page-pixel-step-${reactId.replace(/:/g, '')}`
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (isExcludedPath(pathname)) return
    const svg = svgRef.current
    if (!svg) return

    const filterEl = svg.querySelector('filter')
    const feFlood = svg.querySelector('[data-pixel-step="flood"]')
    const feCell = svg.querySelector('[data-pixel-step="cell"]')
    const feMorph = svg.querySelector('feMorphology')
    if (!(filterEl instanceof SVGFilterElement)) return
    if (!(feFlood instanceof SVGFEFloodElement)) return
    if (!(feCell instanceof SVGFECompositeElement)) return
    if (!(feMorph instanceof SVGFEMorphologyElement)) return

    const filterNode = filterEl
    const feFloodNode = feFlood
    const feCellNode = feCell
    const feMorphNode = feMorph

    const surfaces = Array.from(
      document.querySelectorAll<HTMLElement>('.portfolio-pixel-step-surface'),
    )
    if (!surfaces.length) return

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const filterUrl = `url(#${filterId})`
    const { cellSize, dotSize, dilateRadius } = WHOLE_PAGE_PIXEL_STEP
    const filterPad = 8

    function syncGeometry() {
      const surface = surfaces[0]
      if (!surface) return
      const w = Math.max(surface.clientWidth, 1)
      const h = Math.max(surface.clientHeight, 1)
      const { phaseX, phaseY } = gridPhaseForSurface(surface, cellSize)

      filterNode.setAttribute('x', String(-filterPad))
      filterNode.setAttribute('y', String(-filterPad))
      filterNode.setAttribute('width', String(w + filterPad * 2))
      filterNode.setAttribute('height', String(h + filterPad * 2))

      feFloodNode.setAttribute('x', String(phaseX))
      feFloodNode.setAttribute('y', String(phaseY))
      feFloodNode.setAttribute('width', String(dotSize))
      feFloodNode.setAttribute('height', String(dotSize))

      feCellNode.setAttribute('x', String(phaseX))
      feCellNode.setAttribute('y', String(phaseY))
      feCellNode.setAttribute('width', String(cellSize))
      feCellNode.setAttribute('height', String(cellSize))

      feMorphNode.setAttribute('radius', String(dilateRadius))
    }

    function apply(on: boolean) {
      for (const el of surfaces) {
        el.style.filter = on ? filterUrl : ''
      }
    }

    function sync() {
      const on = !reduceMq.matches
      if (on) syncGeometry()
      apply(on)
    }

    const syncOpts = { passive: true } as const
    let syncRaf = 0
    function scheduleSync() {
      if (syncRaf) return
      syncRaf = requestAnimationFrame(() => {
        syncRaf = 0
        sync()
      })
    }

    sync()
    reduceMq.addEventListener('change', sync)
    window.addEventListener('resize', scheduleSync, syncOpts)
    window.addEventListener('scroll', scheduleSync, syncOpts)

    return () => {
      reduceMq.removeEventListener('change', sync)
      window.removeEventListener('resize', scheduleSync)
      window.removeEventListener('scroll', scheduleSync)
      if (syncRaf) cancelAnimationFrame(syncRaf)
      apply(false)
    }
  }, [pathname, filterId])

  if (isExcludedPath(pathname)) return null

  const {
    dilateRadius,
    alphaSnap,
    alphaSteps,
    quantizeMix,
    sourceMix,
  } = WHOLE_PAGE_PIXEL_STEP
  const alphaTable = alphaStepsTable(alphaSteps)
  const quantizedIn = alphaSnap ? 'quantized' : 'blocks'

  return (
    <svg
      ref={svgRef}
      className="whole-page-pixel-step-defs"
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
          <feFlood
            data-pixel-step="flood"
            floodColor="#fff"
            floodOpacity={1}
            result="dot"
          />
          <feComposite
            data-pixel-step="cell"
            in="dot"
            in2="dot"
            result="cell"
          />
          <feTile in="cell" result="dots" />
          <feComposite
            in="SourceGraphic"
            in2="dots"
            operator="in"
            result="samples"
          />
          <feMorphology
            in="samples"
            operator="dilate"
            radius={dilateRadius}
            result="blocks"
          />
          {alphaSnap ? (
            <feComponentTransfer in="blocks" result="quantized">
              <feFuncR type="identity" />
              <feFuncG type="identity" />
              <feFuncB type="identity" />
              <feFuncA type="discrete" tableValues={alphaTable} />
            </feComponentTransfer>
          ) : null}
          <feComposite
            in={quantizedIn}
            in2="SourceGraphic"
            operator="arithmetic"
            k1={0}
            k2={quantizeMix}
            k3={sourceMix}
            k4={0}
            result="pixelOut"
          />
        </filter>
      </defs>
    </svg>
  )
}