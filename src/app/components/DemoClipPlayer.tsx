'use client'

import {useEffect, useRef} from 'react'

import DemoFisheyeEscape from '@/app/components/DemoFisheyeEscape'
import type {ProjectDemo} from '@/lib/projectDemo'

type Props = {
  demo: ProjectDemo
}

export default function DemoClipPlayer({demo}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (mq.matches) {
        video.pause()
        video.removeAttribute('autoplay')
      } else {
        video.play().catch(() => {})
      }
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const poster = demo.poster

  const placeholder = (
    <div
      className="work-demo__clip-placeholder"
      style={poster?.url ? {backgroundImage: `url(${poster.url})`} : undefined}
      aria-hidden
    />
  )

  const media = (
    <video
      ref={videoRef}
      className="work-demo__clip"
      src={demo.clipUrl}
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      poster={poster?.url || undefined}
    />
  )

  return (
    <div className="work-demo__media work-demo__media--clip">
      <DemoFisheyeEscape placeholder={placeholder}>{media}</DemoFisheyeEscape>
    </div>
  )
}