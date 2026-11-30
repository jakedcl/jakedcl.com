'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef } from 'react'

import { faviconUrl as studioFaviconUrl, publicFavicon32 } from '@/lib/favicon'
import {
  BRAND,
  drawFavicon,
  MASTER,
  scrollRingColors,
  TAU,
  type GlobeColors,
} from '@/lib/globe3d'

import useReducedMotion from './useReducedMotion'

const FAVICON_SIZE = 32
const LOADING_MS = 3000
const LOADING_SETTLE_MS = 400
const LOADING_SPIN_PERIOD_MS = 14000
const INSTANT_NAV_MS = 100
const AWAY_TICK_MS = 1000
const AWAY_SPIN_STEP = 0.5

type TabGlobeProps = {
  faviconAssetUrl: string
  awayTabTitle: string
}

type Mode = 'still' | 'loading' | 'away' | 'scroll'

function isInAppPath(href: string, origin: string): boolean {
  try {
    const url = new URL(href, origin)
    if (url.origin !== origin) return false
    if (url.pathname.startsWith('/studio')) return false
    return true
  } catch {
    return false
  }
}

function pageIsScrollable(): boolean {
  return document.documentElement.scrollHeight > window.innerHeight
}

export default function TabGlobe({ faviconAssetUrl, awayTabTitle }: TabGlobeProps) {
  const pathname = usePathname()
  const reducedMotion = useReducedMotion()
  const modeRef = useRef<Mode>('still')
  const spinRef = useRef(MASTER.spin)
  const savedTitleRef = useRef<string | null>(null)
  const rafRef = useRef<number | null>(null)
  const awayIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const settleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navStartRef = useRef<number | null>(null)
  const loadingStartRef = useRef<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const isStudio = Boolean(pathname?.startsWith('/studio'))

  const stillPngUrl = faviconAssetUrl
    ? studioFaviconUrl(faviconAssetUrl)
    : publicFavicon32()

  const getCanvas = useCallback(() => {
    if (!canvasRef.current) {
      const c = document.createElement('canvas')
      c.width = FAVICON_SIZE
      c.height = FAVICON_SIZE
      canvasRef.current = c
    }
    return canvasRef.current
  }, [])

  const setLinkIcon = useCallback((href: string) => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.sizes = '32x32'
    link.href = href
  }, [])

  const restoreStill = useCallback(() => {
    modeRef.current = 'still'
    spinRef.current = MASTER.spin
    setLinkIcon(stillPngUrl)
  }, [setLinkIcon, stillPngUrl])

  const paintFrame = useCallback(
    (spin: number, colors: GlobeColors = MASTER.colors) => {
      const ctx = getCanvas().getContext('2d')
      if (!ctx) return
      drawFavicon(ctx, FAVICON_SIZE, {
        bg: BRAND.bg,
        spin,
        tilt: BRAND.tilt,
        colors,
      })
      setLinkIcon(getCanvas().toDataURL('image/png'))
    },
    [getCanvas, setLinkIcon],
  )

  const stopLoadingRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const clearSettle = useCallback(() => {
    if (settleTimeoutRef.current !== null) {
      clearTimeout(settleTimeoutRef.current)
      settleTimeoutRef.current = null
    }
  }, [])

  const settleToStill = useCallback(() => {
    stopLoadingRaf()
    modeRef.current = 'still'
    spinRef.current = MASTER.spin
    paintFrame(MASTER.spin)
    clearSettle()
    settleTimeoutRef.current = setTimeout(() => {
      restoreStill()
    }, LOADING_SETTLE_MS)
  }, [clearSettle, paintFrame, restoreStill, stopLoadingRaf])

  const startLoadingSpin = useCallback(() => {
    if (reducedMotion) return
    stopLoadingRaf()
    clearSettle()
    modeRef.current = 'loading'
    loadingStartRef.current = performance.now()

    const tick = (now: number) => {
      if (modeRef.current !== 'loading' || loadingStartRef.current === null) return
      const elapsed = now - loadingStartRef.current
      if (elapsed >= LOADING_MS) {
        settleToStill()
        loadingStartRef.current = null
        return
      }
      const spin =
        MASTER.spin + (elapsed / LOADING_SPIN_PERIOD_MS) * TAU * 4
      spinRef.current = spin
      paintFrame(spin)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [clearSettle, paintFrame, reducedMotion, settleToStill, stopLoadingRaf])

  // Route finished — shorten loading if navigation completed
  useEffect(() => {
    if (isStudio) return
    if (navStartRef.current === null && loadingStartRef.current === null) return

    const navStart = navStartRef.current
    navStartRef.current = null

    if (navStart !== null) {
      const elapsed = performance.now() - navStart
      if (elapsed < INSTANT_NAV_MS) {
        stopLoadingRaf()
        loadingStartRef.current = null
        clearSettle()
        restoreStill()
        return
      }
      if (modeRef.current === 'loading') {
        loadingStartRef.current = null
        settleToStill()
      }
    }
  }, [isStudio, pathname, clearSettle, restoreStill, settleToStill, stopLoadingRaf])

  // Scroll mode
  useEffect(() => {
    if (isStudio) return
    const update = () => {
      if (document.hidden) return
      if (modeRef.current === 'loading' || modeRef.current === 'away') return
      if (!pageIsScrollable()) {
        if (modeRef.current === 'scroll') restoreStill()
        return
      }
      modeRef.current = 'scroll'
      const max = document.documentElement.scrollHeight - window.innerHeight
      const prog = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const colors = scrollRingColors(prog)
      const spin = reducedMotion ? MASTER.spin : MASTER.spin + prog * TAU
      spinRef.current = spin
      paintFrame(spin, colors)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      if (modeRef.current === 'scroll') restoreStill()
    }
  }, [isStudio, paintFrame, pathname, reducedMotion, restoreStill])

  // In-app navigations
  useEffect(() => {
    if (isStudio) return
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const target = event.target
      if (!(target instanceof Element)) return
      const anchor = target.closest('a')
      if (!anchor?.href) return
      if (!isInAppPath(anchor.href, window.location.origin)) return
      const dest = new URL(anchor.href)
      if (dest.pathname === pathname) return

      navStartRef.current = performance.now()
      if (!reducedMotion) startLoadingSpin()
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [isStudio, pathname, reducedMotion, startLoadingSpin])

  // Away tab
  useEffect(() => {
    if (isStudio) return
    const onVisibility = () => {
      if (document.hidden) {
        stopLoadingRaf()
        loadingStartRef.current = null
        modeRef.current = 'away'
        savedTitleRef.current = document.title
        if (awayTabTitle) document.title = awayTabTitle

        if (!reducedMotion) {
          awayIntervalRef.current = setInterval(() => {
            spinRef.current += AWAY_SPIN_STEP
            paintFrame(spinRef.current)
          }, AWAY_TICK_MS)
        }
      } else {
        if (awayIntervalRef.current !== null) {
          clearInterval(awayIntervalRef.current)
          awayIntervalRef.current = null
        }
        if (savedTitleRef.current !== null) {
          document.title = savedTitleRef.current
          savedTitleRef.current = null
        }
        spinRef.current = MASTER.spin
        restoreStill()
      }
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [awayTabTitle, isStudio, paintFrame, reducedMotion, restoreStill, stopLoadingRaf])

  useEffect(() => {
    if (isStudio) return
    restoreStill()
    return () => {
      stopLoadingRaf()
      clearSettle()
      if (awayIntervalRef.current !== null) clearInterval(awayIntervalRef.current)
    }
  }, [clearSettle, isStudio, restoreStill, stopLoadingRaf])

  if (isStudio) return null
  return null
}