'use client'

import {usePathname, useRouter, useSearchParams} from 'next/navigation'
import {useCallback, useMemo} from 'react'

import type {ProjectTrait, WorkFilterLabels} from '@/lib/content'
import {PROJECT_TRAITS, parseWorkFilterState, traitLabelFor, workFilterSearch, type WorkFilterState} from '@/lib/workFilters'

export default function WorkTraitFilters({labels}: {labels: WorkFilterLabels}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const state = useMemo(() => parseWorkFilterState(searchParams), [searchParams])

  const setState = useCallback(
    (next: WorkFilterState) => {
      const suffix = workFilterSearch(next)
      router.push(`${pathname}${suffix}`, {scroll: false})
    },
    [pathname, router],
  )

  if (
    !labels.traitFilterAllLabel &&
    !labels.traitFilterBusinessLabel &&
    !labels.traitFilterMapsLabel &&
    !labels.traitFilterCreativeLabel &&
    !labels.traitFilterClientWorkLabel
  ) {
    return null
  }

  const traitChoices: Array<{id: ProjectTrait | 'all'; label: string}> = [
    ...(labels.traitFilterAllLabel ? [{id: 'all' as const, label: labels.traitFilterAllLabel}] : []),
    ...PROJECT_TRAITS.map((trait) => ({
      id: trait,
      label: traitLabelFor(trait, labels),
    })).filter((choice) => choice.label),
  ]

  if (traitChoices.length === 0 && !labels.traitFilterClientWorkLabel) return null

  const activeTrait = state.trait
  const clientId = 'work-filter-client'

  return (
    <section className="work-trait-filters" aria-label={labels.traitFilterAriaLabel || undefined}>
      <div className="work-trait-filters__traits" role="group">
        {traitChoices.map((choice) => {
          const on = choice.id === 'all' ? activeTrait === null : activeTrait === choice.id
          return (
            <button
              key={choice.id}
              type="button"
              className={`work-trait-filters__btn${on ? ' work-trait-filters__btn--on' : ''}`}
              aria-pressed={on}
              onClick={() =>
                setState({
                  trait: choice.id === 'all' ? null : choice.id,
                  clientOnly: state.clientOnly,
                })
              }
            >
              {choice.label}
            </button>
          )
        })}
      </div>
      {labels.traitFilterClientWorkLabel ? (
        <label className="work-trait-filters__client" htmlFor={clientId}>
          <input
            id={clientId}
            type="checkbox"
            className="work-trait-filters__check"
            checked={state.clientOnly}
            onChange={(event) =>
              setState({
                trait: state.trait,
                clientOnly: event.target.checked,
              })
            }
          />
          <span>{labels.traitFilterClientWorkLabel}</span>
        </label>
      ) : null}
    </section>
  )
}