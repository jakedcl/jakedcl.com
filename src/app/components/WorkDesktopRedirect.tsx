'use client'

import {useRouter} from 'next/navigation'
import {useEffect} from 'react'

/** On wide viewports, /work opens the first project so the list+detail layout matches desktop mockups. */
export default function WorkDesktopRedirect({firstSlug}: {firstSlug: string}) {
  const router = useRouter()
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const go = () => {
      if (mq.matches) router.replace(`/work/${firstSlug}`)
    }
    go()
    mq.addEventListener('change', go)
    return () => mq.removeEventListener('change', go)
  }, [firstSlug, router])
  return null
}