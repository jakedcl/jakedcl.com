'use client'

import {useEffect} from 'react'

import {
  burstLocalCenter,
  burstLocalFromPointer,
  findSignalClickBurstHost,
  spawnSignalClickBurst,
} from '@/lib/signalClickBurst'

export default function SignalClickBurst() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.portfolio-shell')
    if (!root) return

    const onPointerDown: EventListener = (evt) => {
      const e = evt as PointerEvent
      if (e.button !== 0) return
      const host = findSignalClickBurstHost(e.target)
      if (!host) return
      const {x, y} = burstLocalFromPointer(host, e.clientX, e.clientY)
      spawnSignalClickBurst(host, x, y)
    }

    const onKeyDown: EventListener = (evt) => {
      const e = evt as KeyboardEvent
      if (e.key !== 'Enter' && e.key !== ' ') return
      if (e.repeat) return
      const host = findSignalClickBurstHost(e.target)
      if (!host) return
      const {x, y} = burstLocalCenter(host)
      spawnSignalClickBurst(host, x, y)
    }

    root.addEventListener('pointerdown', onPointerDown, {passive: true, capture: true})
    root.addEventListener('keydown', onKeyDown, {capture: true})

    return () => {
      root.removeEventListener('pointerdown', onPointerDown, {capture: true})
      root.removeEventListener('keydown', onKeyDown, {capture: true})
    }
  }, [])

  return null
}