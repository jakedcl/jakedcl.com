'use client'

import {useRouter, useSearchParams} from 'next/navigation'
import {useEffect, useMemo} from 'react'

import type {ProjectRow} from '@/lib/content'
import {filterWorkProjects, parseWorkFilterState, workFilterSearch} from '@/lib/workFilters'

/** On wide viewports, /work opens the first visible project so the list+detail layout matches desktop mockups. */
export default function WorkDesktopRedirect({projects}: {projects: ProjectRow[]}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const filterState = useMemo(() => parseWorkFilterState(searchParams), [searchParams])
  const searchSuffix = workFilterSearch(filterState)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const go = () => {
      if (!mq.matches) return
      const visible = filterWorkProjects(projects, filterState)
      const firstSlug = visible.find((p) => p.slug)?.slug ?? projects.find((p) => p.slug)?.slug
      if (!firstSlug) return
      router.replace(`/work/${firstSlug}${searchSuffix}`)
    }
    go()
    mq.addEventListener('change', go)
    return () => mq.removeEventListener('change', go)
  }, [filterState, projects, router, searchSuffix])

  return null
}