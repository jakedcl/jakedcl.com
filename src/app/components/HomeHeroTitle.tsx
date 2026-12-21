'use client'

import {useEffect, useState} from 'react'

import IntroName from '@/app/components/IntroName'
import {introTitleCompact} from '@/lib/sections'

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

  return (
    <div className="opt1-hero__title-wrap">
      <IntroName
        key={replayKey}
        title={title}
        compact={introTitleCompact(title)}
      />
    </div>
  )
}