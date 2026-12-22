'use client'

import {useEffect, useState} from 'react'

import {GlobeMenuButton} from '@/app/components/MobileMenu'
import IntroName, {introGlobeDelaySeconds, introTypingDoneMs} from '@/app/components/IntroName'
import {introTitleCompact} from '@/lib/sections'

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function HomeHeroTitleInner({title, menuLabel}: {title: string; menuLabel: string}) {
  const [ready, setReady] = useState(prefersReducedMotion)

  useEffect(() => {
    if (ready) return
    const ms = introTypingDoneMs(title)
    const timer = window.setTimeout(() => setReady(true), ms)
    return () => window.clearTimeout(timer)
  }, [title, ready])

  return (
    <div className={`opt1-hero__title-wrap${menuLabel ? ' opt1-hero__title-wrap--menu' : ''}`}>
      <IntroName title={title} compact={introTitleCompact(title)} ready={ready} />
      {menuLabel ? (
        <GlobeMenuButton
          label={menuLabel}
          zap={!ready}
          zapDelaySeconds={introGlobeDelaySeconds(title)}
        />
      ) : null}
    </div>
  )
}

/** Big title typewriter on the homepage hero. On narrow screens its globe is the menu button. */
export default function HomeHeroTitle({title, menuLabel}: {title: string; menuLabel: string}) {
  const [replayKey, setReplayKey] = useState(0)

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setReplayKey((key) => key + 1)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  if (!title) return null

  return <HomeHeroTitleInner key={replayKey} title={title} menuLabel={menuLabel} />
}