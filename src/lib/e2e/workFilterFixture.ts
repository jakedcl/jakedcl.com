import type {ProjectRow, WorkFilterLabels} from '@/lib/content'

/** Playwright-only work list data (page hidden unless `E2E_WORK_FILTER_FIXTURE=1`). */
export const E2E_WORK_FILTER_LABELS: WorkFilterLabels = {
  traitFilterAllLabel: 'All',
  traitFilterBusinessLabel: 'Business',
  traitFilterMapsLabel: 'Maps',
  traitFilterCreativeLabel: 'Creative',
  traitFilterClientWorkLabel: 'Client work',
  traitClientBadgeLabel: 'Client',
  traitFilterAriaLabel: 'Filter work by trait',
  traitFilterEmptyMessage: 'No work matches these filters.',
}

export const E2E_WORK_PROJECTS: ProjectRow[] = [
  {
    _id: 'e2e-maps',
    name: 'Metro Maps Demo',
    slug: 'e2e-maps',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'maps',
    isClientWork: false,
    traitNote: '',
  },
  {
    _id: 'e2e-business',
    name: "America's Clean Team",
    slug: 'e2e-business',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'business',
    isClientWork: true,
    traitNote: 'Charity',
  },
  {
    _id: 'e2e-creative',
    name: 'Creative Piece',
    slug: 'e2e-creative',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'creative',
    isClientWork: false,
    traitNote: '',
  },
]