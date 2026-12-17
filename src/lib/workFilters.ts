import type {ProjectRow, ProjectTrait, WorkFilterLabels} from '@/lib/content'

export const PROJECT_TRAITS = ['business', 'maps', 'creative'] as const satisfies readonly ProjectTrait[]

export type WorkFilterState = {
  trait: ProjectTrait | null
  clientOnly: boolean
}

export function parseWorkFilterState(params: Pick<URLSearchParams, 'get'>): WorkFilterState {
  const rawTrait = params.get('trait')?.trim().toLowerCase() ?? ''
  const trait = PROJECT_TRAITS.includes(rawTrait as ProjectTrait) ? (rawTrait as ProjectTrait) : null
  const clientOnly = params.get('client') === '1'
  return {trait, clientOnly}
}

export function workFiltersActive(state: WorkFilterState): boolean {
  return state.trait !== null || state.clientOnly
}

/** Builds `?trait=…&client=1`, or an empty string when filters are at defaults. */
export function workFilterSearch(state: WorkFilterState): string {
  const q = new URLSearchParams()
  if (state.trait) q.set('trait', state.trait)
  if (state.clientOnly) q.set('client', '1')
  const s = q.toString()
  return s ? `?${s}` : ''
}

export function traitLabelFor(trait: ProjectTrait, labels: WorkFilterLabels): string {
  if (trait === 'business') return labels.traitFilterBusinessLabel
  if (trait === 'maps') return labels.traitFilterMapsLabel
  return labels.traitFilterCreativeLabel
}

export function projectMatchesWorkFilters(project: Pick<ProjectRow, 'trait' | 'isClientWork'>, state: WorkFilterState): boolean {
  if (state.clientOnly && !project.isClientWork) return false
  if (state.trait && project.trait !== state.trait) return false
  return true
}

export function filterWorkProjects(projects: ProjectRow[], state: WorkFilterState): ProjectRow[] {
  if (!workFiltersActive(state)) return projects
  return projects.filter((p) => projectMatchesWorkFilters(p, state))
}

/** Replaces the first run of digits in the Studio count line when present (e.g. `14 projects` → `3 projects`). */
export function projectCountLine(baseLabel: string, visibleCount: number, totalCount: number): string {
  const label = baseLabel.trim()
  if (!label) return ''
  if (visibleCount === totalCount || !/\d+/.test(label)) return label
  return label.replace(/\d+/, String(visibleCount))
}