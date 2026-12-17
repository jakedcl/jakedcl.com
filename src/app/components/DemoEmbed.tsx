'use client'

import dynamic from 'next/dynamic'
import {useEffect, useRef, useState} from 'react'

import DemoInView from '@/app/components/DemoInView'
import Opt1SignalCtaLink from '@/app/components/Opt1SignalCtaLink'
import type {ProjectDemo} from '@/lib/projectDemo'
import {projectDemoIsRenderable} from '@/lib/projectDemo'

const DemoClipPlayer = dynamic(() => import('@/app/components/DemoClipPlayer'))
const DemoIframeEmbed = dynamic(() => import('@/app/components/DemoIframeEmbed'))
const StatenArrivalsWidget = dynamic(() => import('@/app/components/StatenArrivalsWidget'))

type Props = {
  demo: ProjectDemo
}

function DemoBody({demo}: Props) {
  const rootRef = useRef<HTMLElement>(null)
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      rootMargin: '80px',
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const load = onScreen

  return (
    <section ref={rootRef} className="work-project-page__block work-demo" aria-labelledby={demo.heading ? 'work-demo-heading' : undefined}>
      {demo.heading ? (
        <h2 id="work-demo-heading" className="work-project-page__subhead">
          {demo.heading}
        </h2>
      ) : null}
      {demo.body ? <p className="work-demo__body">{demo.body}</p> : null}

      {demo.kind === 'clip' ? <DemoClipPlayer demo={demo} /> : null}
      {demo.kind === 'iframe' ? <DemoIframeEmbed demo={demo} load={load} /> : null}
      {demo.kind === 'liveWidget' && demo.widget === 'statenArrivals' ? (
        <StatenArrivalsWidget demo={demo} load={load} onScreen={onScreen} />
      ) : null}

      {demo.caption ? <p className="work-demo__caption">{demo.caption}</p> : null}

      {demo.ctaLabel && demo.ctaUrl ? (
        <p className="work-demo__cta">
          <Opt1SignalCtaLink href={demo.ctaUrl} variant="solid">
            {demo.ctaLabel}
          </Opt1SignalCtaLink>
        </p>
      ) : null}
    </section>
  )
}

export default function DemoEmbed({demo}: Props) {
  if (!projectDemoIsRenderable(demo)) return null

  return (
    <DemoInView>
      <DemoBody demo={demo} />
    </DemoInView>
  )
}