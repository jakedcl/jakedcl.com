'use client'

import {useState} from 'react'

import DemoFisheyeEscape from '@/app/components/DemoFisheyeEscape'
import type {ProjectDemo} from '@/lib/projectDemo'

type Props = {
  demo: ProjectDemo
  load: boolean
}

export default function DemoIframeEmbed({demo, load}: Props) {
  const [interactive, setInteractive] = useState(false)
  const [coarse] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  )

  const height = demo.embedHeight
  const placeholder = (
    <div className="work-demo__iframe-placeholder" style={{height}} aria-hidden />
  )

  const frame = load ? (
    <iframe
      title={demo.embedTitle || demo.heading || 'Embedded demo'}
      src={demo.embedUrl}
      className="work-demo__iframe"
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="fullscreen"
    />
  ) : null

  const overlay =
    coarse && load && frame && !interactive ? (
      <button
        type="button"
        className="work-demo__iframe-overlay"
        onClick={() => setInteractive(true)}
      >
        {demo.embedInteractLabel}
      </button>
    ) : null

  return (
    <div
      className="work-demo__media work-demo__media--iframe"
      style={{'--work-demo-embed-height': `${height}px`} as Record<string, string>}
    >
      <DemoFisheyeEscape placeholder={placeholder}>
        <div className="work-demo__iframe-shell" style={{height}}>
          {frame}
          {overlay}
        </div>
      </DemoFisheyeEscape>
    </div>
  )
}