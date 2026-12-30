import type {ProjectRow, WorkFilterLabels} from '@/lib/content'
import {WORK_FILTER_LABELS} from '@/lib/labels'

/** Playwright-only work list data (page hidden unless `E2E_WORK_FILTER_FIXTURE=1`). */
export const E2E_WORK_FILTER_LABELS: WorkFilterLabels = {
  ...WORK_FILTER_LABELS,
  traitFilterAllLabel: 'ALL',
  traitFilterToolLabel: 'TOOL',
  traitFilterWebsiteLabel: 'WEBSITE',
}

export const E2E_WORK_PROJECTS: ProjectRow[] = [
  {
    _id: 'e2e-tool',
    name: 'Logiparty Tool',
    slug: 'e2e-tool',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'tool',
    isClientWork: false,
    traitNote: '',
  },
  {
    _id: 'e2e-website',
    name: "America's Clean Team",
    slug: 'e2e-website',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'website',
    isClientWork: true,
    traitNote: 'Charity',
  },
  {
    _id: 'e2e-website-2',
    name: 'Metro Tapes',
    slug: 'e2e-website-2',
    description: '',
    link: '',
    githubUrl: '',
    photos: [],
    trait: 'website',
    isClientWork: false,
    traitNote: '',
  },
]