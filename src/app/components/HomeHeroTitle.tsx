'use client'

import {useEffect, useState} from 'react'

import IntroName, {introTypingDoneMs} from '@/app/components/IntroName'
import {introTitleCompact} from '@/lib/sections'

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function HomeHeroTitleInner({title}: {title: string}) {
  const [ready, setReady] = useState(prefersReducedMotion)

  useEffect(() => {
    if (ready) return
    const ms = introTypingDoneMs(title)
    const timer = window.setTimeout(() => setReady(true), ms)
    return () => window.clearTimeout(timer)
  }, [title, ready])

  return (
    <div className="opt1-hero__title-wrap">
      <IntroName title={title} compact={introTitleCompact(title)} ready={ready} />
    </div>
  )
}

/** Big title typewriter on the homepage hero. */
export default function HomeHeroTitle({title}: {title: string}) {
  const [replayKey, setReplayKey] = useState(0)

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setReplayKey((key) => key + 1)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  if (!title) return null

  return <HomeHeroTitleInner key={replayKey} title={title} />
}