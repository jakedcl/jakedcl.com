import type {PortableTextBlock} from 'next-sanity'

import {
  CONTACT_FORM_LABELS,
  SITE_LABELS,
  WORK_FILTER_LABELS,
  WORK_LABELS,
  type ContactFormLabels,
} from '@/lib/labels'
import {photoLocationFrom, type PhotoLocation} from '@/lib/photoLocation'
import {projectDemoFrom, type ProjectDemo} from '@/lib/projectDemo'
import {resolveProjectTech, stripTrailingBuiltWithDetails} from '@/lib/projectTech'
import {
  safeAbsoluteHttpUrl,
  safeHttpUrl,
  safeHttpUrlAsTyped,
  sanitizeHref,
} from '@/lib/safeWeb'
import type {SectionSlug} from '@/lib/routes'
import {resolveUnifiedStackItems} from '@/lib/stackPageItems'
import {PROJECT_TRAITS, type ProjectTrait} from '@/lib/workFilters'
import {sanityFetch} from '@/sanity/lib/fetch'
import {
  aboutPageQuery,
  photosPageQuery,
  homeQuery,
  pathLookupQuery,
  projectPageQuery,
  projectSlugsQuery,
  projectsPageQuery,
  workFilterLabelsQuery,
  siteQuery,
  skillsPageQuery,
} from '@/sanity/lib/queries'
import type {PathLookupQueryResult, PhotosPageQueryResult, ProjectSlugsQueryResult} from '@/sanity/sanity.types'

/*
 * Everything about Jake and his work comes from Studio through these loaders.
 * Values are trimmed; an empty field stays empty and the page leaves that
 * element out. Buttons, headings, and screen-reader text are in labels.ts.
 */

type Raw<T> = {[K in keyof T]?: T[K] | null}

export type Link = {_key?: string; label: string; href: string}
export type Image = {url: string; alt: string; caption: string; width?: number; height?: number; hotspot?: {x: number; y: number}}
export type Seo = {title: string; description: string; shareTitle: string; shareDescription: string}
export type Role = {_key?: string; title: string; organization: string; organizationUrl: string; period: string; bullets: string[]; hideBehindSeeMore?: boolean}
export type Certification = {_key?: string; name: string; issuer: string; date: string; linkText: string; url: string}
export type NavLabels = Record<SectionSlug, string>

export type SiteChrome = {
  overviewNavLabel: string
  contactSidebarLabel: string
  menuOpenLabel: string
  menuCloseLabel: string
}

export type StackIconRef = {_key?: string; name: string; iconSlug: string}

export type SignalAccent = 'yellow' | 'blue' | 'red' | 'green'

export type HowItWorksStep = {
  _key?: string
  title: string
  body: string
  iconSlug: string
  accent: SignalAccent
}

/** Studio's optional replacement for a page's automatic Google and sharing text. */
export type SearchText = {title: string; description: string}
export type PageKey = 'home' | 'work' | 'photos' | 'about'

export type Site = SiteChrome & {
  loadError: boolean
  bigTitle: string
  name: string
  tagline: string
  shortBio: string
  footerLinks: Link[]
  newTabNote: string
  navAriaLabel: string
  photosNavLabel: string
  nav: NavLabels
  siteUrl: string
  allowIndexing: boolean
  hiddenPaths: string[]
  keywords: string[]
  shareImage: Image | null
  cardTopLine: string
  cardGreenWord: string
  search: Record<PageKey, SearchText>
}

export function text(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

function texts(value: Array<string | null> | null | undefined): string[] {
  return (value ?? []).map((item) => text(item)).filter(Boolean)
}

export {safeHttpUrl as httpUrl}

const httpUrl = safeHttpUrl

/** Site address without a trailing slash, e.g. https://jakedcl.com */
function siteUrlFrom(value: string | null | undefined): string {
  return safeAbsoluteHttpUrl(value)
}

type RawImage = (Raw<{url: string; alt: string; caption: string; width: number; height: number}> & {
  hotspot?: {x?: number | null; y?: number | null} | null
}) | null | undefined

function imageFrom(raw: RawImage): Image | null {
  const url = httpUrl(raw?.url)
  if (!url) return null
  return {
    url,
    alt: text(raw?.alt),
    caption: text(raw?.caption),
    width: raw?.width ?? undefined,
    height: raw?.height ?? undefined,
    ...(typeof raw?.hotspot?.x === 'number' && typeof raw?.hotspot?.y === 'number'
      ? {hotspot: {x: raw.hotspot.x, y: raw.hotspot.y}}
      : {}),
  }
}

function imagesFrom(value: RawImage[] | null | undefined): Image[] {
  return (value ?? []).map(imageFrom).filter((image): image is Image => image !== null)
}

/** Studio page addresses are slug strings; anything odd is dropped rather than linked. */
function slugFrom(value: string | null | undefined): string {
  const slug = text(value)
  return /^[a-z0-9][a-z0-9-]*$/i.test(slug) ? slug : ''
}

function searchFrom(raw: Raw<SearchText> | null | undefined): SearchText {
  return {title: text(raw?.title), description: text(raw?.description)}
}

function richTextFrom(value: PortableTextBlock[] | null | undefined): PortableTextBlock[] {
  if (!Array.isArray(value)) return []
  return value.filter((block) => {
    if (block._type !== 'block' || !Array.isArray(block.children)) return false
    return block.children.some(
      (child) =>
        !!child && typeof child === 'object' && 'text' in child &&
        typeof child.text === 'string' && child.text.trim().length > 0,
    )
  })
}

/** Display default when My info “Your name” is still empty in the dataset. */
export const HOME_HERO_NAME_FALLBACK = 'Jake DeCore-Lurker'

export function homeHeroName(name: string): string {
  const trimmed = name.trim()
  return trimmed || HOME_HERO_NAME_FALLBACK
}

/** The homepage paragraph: the short bio only. Empty means no paragraph. */
export function homeHeroLede(shortBio: string): string {
  return shortBio.trim()
}

function linksFrom(value: Array<Raw<Link>> | null | undefined): Link[] {
  const items: Link[] = []
  for (const item of value ?? []) {
    const label = text(item.label)
    const href = sanitizeHref(item.href)
    if (label && href) items.push({_key: item._key ?? undefined, label, href})
  }
  return items
}

function isGitHubProfileHref(href: string): boolean {
  if (!href.startsWith('http')) return false
  try {
    const url = new URL(href)
    if (url.hostname.replace(/^www\./, '') !== 'github.com') return false
    return url.pathname.split('/').filter(Boolean).length === 1
  } catch {
    return false
  }
}

/** Jake's GitHub profile, from the contact links in My info. */
export function githubProfileHref(links: Link[]): string {
  return links.find((link) => isGitHubProfileHref(link.href))?.href ?? ''
}

/** Phone, email, and GitHub profile from the contact links in My info. */
export function homeContactLinks(links: Link[]): Link[] {
  let phone: Link | undefined
  let email: Link | undefined
  let github: Link | undefined
  for (const link of links) {
    if (!phone && link.href.startsWith('tel:')) phone = link
    else if (!email && link.href.startsWith('mailto:')) email = link
    else if (!github && isGitHubProfileHref(link.href)) github = link
  }
  return [phone, email, github].filter((item): item is Link => item !== undefined)
}

function resumeRolesFrom(value: Array<Raw<AboutResumeRole>> | null | undefined): AboutResumeRole[] {
  const roles: AboutResumeRole[] = []
  for (const role of value ?? []) {
    const title = text(role.title)
    const organization = text(role.organization)
    if (!title || !organization) continue
    roles.push({
      _key: role._key ?? undefined,
      title,
      organization,
      organizationUrl: httpUrl(role.organizationUrl),
      period: text(role.period),
    })
  }
  return roles
}

function stackItemsFrom(
  value: Array<{_key?: string; name?: string | null; iconSlug?: string | null}> | null | undefined,
): StackIconRef[] {
  const items: StackIconRef[] = []
  for (const item of value ?? []) {
    const name = text(item.name)
    if (!name) continue
    const iconSlug = text(item.iconSlug)
    items.push({_key: item._key, name, iconSlug})
  }
  return items
}

const signalAccent = (value: string | null | undefined): SignalAccent | '' => {
  const v = text(value)
  if (v === 'yellow' || v === 'blue' || v === 'red' || v === 'green') return v
  return ''
}

function howItWorksFrom(
  value: Array<{
    _key?: string
    title?: string | null
    body?: string | null
    iconSlug?: string | null
    accent?: string | null
  }> | null | undefined,
): HowItWorksStep[] {
  const steps: HowItWorksStep[] = []
  for (const step of value ?? []) {
    const title = text(step.title)
    const accent = signalAccent(step.accent)
    if (!title || !accent) continue
    steps.push({
      _key: step._key,
      title,
      body: text(step.body),
      iconSlug: text(step.iconSlug),
      accent,
    })
  }
  return steps
}

const SITE_CHROME = {
  contactSidebarLabel: SITE_LABELS.contactSidebarLabel,
  menuOpenLabel: SITE_LABELS.menuOpenLabel,
  menuCloseLabel: SITE_LABELS.menuCloseLabel,
  newTabNote: SITE_LABELS.newTabNote,
  navAriaLabel: SITE_LABELS.navAriaLabel,
}

const EMPTY_SEARCH: SearchText = {title: '', description: ''}

const EMPTY_SITE: Site = {
  ...SITE_CHROME,
  loadError: false,
  overviewNavLabel: '',
  bigTitle: '',
  name: '',
  tagline: '',
  shortBio: '',
  footerLinks: [],
  photosNavLabel: '',
  nav: {work: '', about: ''},
  siteUrl: '',
  allowIndexing: false,
  hiddenPaths: [],
  keywords: [],
  shareImage: null,
  cardTopLine: '',
  cardGreenWord: '',
  search: {home: EMPTY_SEARCH, work: EMPTY_SEARCH, photos: EMPTY_SEARCH, about: EMPTY_SEARCH},
}

type RawSite = {
  me?: (Raw<{name: string; title: string; shortBio: string}> & {links?: Array<Raw<Link>> | null}) | null
  bigTitle?: string | null
  menu?: Raw<Record<'overview' | 'work' | 'photos' | 'about', string>> | null
  seo?: (Raw<Pick<Site, 'siteUrl' | 'allowIndexing' | 'cardTopLine' | 'cardGreenWord'>> & {
    shareImage?: RawImage
    hiddenPaths?: Array<string | null> | null
    keywords?: Array<string | null> | null
    pages?: Raw<Record<PageKey, Raw<SearchText>>> | null
  }) | null
}

export async function getSite(): Promise<Site> {
  let raw: RawSite | null
  try {
    raw = await sanityFetch<RawSite | null>(siteQuery)
  } catch {
    return {...EMPTY_SITE, loadError: true}
  }
  const me = raw?.me
  const menu = raw?.menu
  const s = raw?.seo ?? {}
  return {
    ...SITE_CHROME,
    loadError: false,
    overviewNavLabel: text(menu?.overview),
    photosNavLabel: text(menu?.photos),
    nav: {work: text(menu?.work), about: text(menu?.about)},
    bigTitle: text(raw?.bigTitle),
    name: text(me?.name),
    tagline: text(me?.title),
    shortBio: text(me?.shortBio),
    footerLinks: linksFrom(me?.links),
    siteUrl: siteUrlFrom(s.siteUrl),
    allowIndexing: s.allowIndexing === true,
    hiddenPaths: texts(s.hiddenPaths).filter((p) => p.startsWith('/')),
    keywords: texts(s.keywords),
    shareImage: imageFrom(s.shareImage),
    cardTopLine: text(s.cardTopLine),
    cardGreenWord: text(s.cardGreenWord),
    search: {
      home: searchFrom(s.pages?.home),
      work: searchFrom(s.pages?.work),
      photos: searchFrom(s.pages?.photos),
      about: searchFrom(s.pages?.about),
    },
  }
}

export type FeaturedProject = {
  _id: string
  name: string
  slug: string
  pitch: string
  description: string
  link: string
  githubUrl: string
  photos: Image[]
  howItWorks: HowItWorksStep[]
}

export type Home = {
  loadError: boolean
  emailMeLabel: string
  contactForm: ContactFormLabels
  seeWorkLabel: string
  githubLabel: string
  workExplainedHeading: string
  allProjectsLinkLabel: string
  featuredDetailsLinkLabel: string
  featured: FeaturedProject[]
}

export type {ProjectTrait} from '@/lib/workFilters'

function traitFrom(value: string | null | undefined): ProjectTrait | null {
  const trimmed = text(value)
  return (PROJECT_TRAITS as readonly string[]).includes(trimmed) ? (trimmed as ProjectTrait) : null
}

export type WorkFilterLabels = {
  traitFilterAllLabel: string
  traitFilterToolLabel: string
  traitFilterWebsiteLabel: string
  traitFilterClientWorkLabel: string
  traitClientBadgeLabel: string
  traitFilterAriaLabel: string
  traitFilterEmptyMessage: string
}

type RawWorkFilterLabels = {
  traitFilterAllLabel?: string | null
  traitFilterToolLabel?: string | null
  traitFilterWebsiteLabel?: string | null
  traitFilterClientWorkLabel?: string | null
  traitClientBadgeLabel?: string | null
  traitFilterAriaLabel?: string | null
  traitFilterEmptyMessage?: string | null
}

export function workFilterLabelsFrom(raw: RawWorkFilterLabels | null | undefined): WorkFilterLabels {
  return {
    traitFilterAllLabel: text(raw?.traitFilterAllLabel) || WORK_FILTER_LABELS.traitFilterAllLabel,
    traitFilterToolLabel: text(raw?.traitFilterToolLabel) || WORK_FILTER_LABELS.traitFilterToolLabel,
    traitFilterWebsiteLabel: text(raw?.traitFilterWebsiteLabel) || WORK_FILTER_LABELS.traitFilterWebsiteLabel,
    traitFilterClientWorkLabel: text(raw?.traitFilterClientWorkLabel) || WORK_FILTER_LABELS.traitFilterClientWorkLabel,
    traitClientBadgeLabel: text(raw?.traitClientBadgeLabel) || WORK_FILTER_LABELS.traitClientBadgeLabel,
    traitFilterAriaLabel: text(raw?.traitFilterAriaLabel) || WORK_FILTER_LABELS.traitFilterAriaLabel,
    traitFilterEmptyMessage: text(raw?.traitFilterEmptyMessage) || WORK_FILTER_LABELS.traitFilterEmptyMessage,
  }
}

type RawProject = {
  _id: string
  name?: string | null
  slug?: string | null
  description?: string | null
  featuredPitch?: string | null
  link?: string | null
  githubUrl?: string | null
  trait?: string | null
  isClientWork?: boolean | null
  traitNote?: string | null
  techStack?: Array<string | null> | null
  builtWith?: Array<string | null> | null
  howItWorks?: Parameters<typeof howItWorksFrom>[0]
  photos?: RawImage[] | null
  details?: PortableTextBlock[] | null
  demo?: Parameters<typeof projectDemoFrom>[0]
  search?: Raw<SearchText> | null
}

function projectRowFrom(p: RawProject): ProjectRow | null {
  const name = text(p.name)
  if (!name) return null
  return {
    _id: p._id,
    name,
    slug: slugFrom(p.slug),
    description: text(p.description),
    link: safeHttpUrlAsTyped(p.link),
    githubUrl: safeHttpUrlAsTyped(p.githubUrl),
    photos: imagesFrom(p.photos),
    trait: traitFrom(p.trait),
    isClientWork: p.isClientWork === true,
    traitNote: text(p.traitNote),
  }
}

export async function getHome(): Promise<Home> {
  try {
    const raw = await sanityFetch<{
      page?: Raw<
        Pick<
          Home,
          | 'emailMeLabel'
          | 'seeWorkLabel'
          | 'githubLabel'
          | 'workExplainedHeading'
          | 'allProjectsLinkLabel'
          | 'featuredDetailsLinkLabel'
        >
      > | null
      featured?: RawProject[] | null
    } | null>(homeQuery)
    const page = raw?.page
    const featured: FeaturedProject[] = []
    for (const p of raw?.featured ?? []) {
      const name = text(p.name)
      const slug = slugFrom(p.slug)
      if (!name || !slug) continue
      featured.push({
        _id: p._id,
        name,
        slug,
        pitch: text(p.featuredPitch) || text(p.description),
        description: text(p.description),
        link: safeHttpUrlAsTyped(p.link),
        githubUrl: safeHttpUrlAsTyped(p.githubUrl),
        photos: imagesFrom(p.photos),
        howItWorks: howItWorksFrom(p.howItWorks),
      })
    }
    return {
      loadError: false,
      emailMeLabel: text(page?.emailMeLabel),
      contactForm: CONTACT_FORM_LABELS,
      seeWorkLabel: text(page?.seeWorkLabel),
      githubLabel: text(page?.githubLabel) || 'GitHub',
      workExplainedHeading: text(page?.workExplainedHeading),
      allProjectsLinkLabel: text(page?.allProjectsLinkLabel),
      featuredDetailsLinkLabel:
        text(page?.featuredDetailsLinkLabel) || WORK_LABELS.detailsLinkLabel,
      featured,
    }
  } catch {
    return {
      loadError: true,
      emailMeLabel: '',
      contactForm: CONTACT_FORM_LABELS,
      seeWorkLabel: '',
      githubLabel: 'GitHub',
      workExplainedHeading: '',
      allProjectsLinkLabel: '',
      featuredDetailsLinkLabel: WORK_LABELS.detailsLinkLabel,
      featured: [],
    }
  }
}

export type ProjectRow = {
  _id: string
  name: string
  slug: string
  description: string
  link: string
  githubUrl: string
  photos: Image[]
  trait: ProjectTrait | null
  isClientWork: boolean
  traitNote: string
}

export type ProjectsPage = {
  loadError: boolean
  projectCountLabel: string
  filterLabels: WorkFilterLabels
  projects: ProjectRow[]
}

export async function getWorkFilterLabels(): Promise<WorkFilterLabels> {
  try {
    const raw = await sanityFetch<RawWorkFilterLabels | null>(workFilterLabelsQuery)
    return workFilterLabelsFrom(raw)
  } catch {
    return workFilterLabelsFrom(null)
  }
}

export async function getProjectsPage(): Promise<ProjectsPage> {
  try {
    const raw = await sanityFetch<{filterLabels: RawWorkFilterLabels | null; projects: RawProject[] | null} | null>(
      projectsPageQuery,
    )
    const projects = (raw?.projects ?? []).map(projectRowFrom).filter((p): p is ProjectRow => p !== null && Boolean(p.slug))
    const filterLabels = workFilterLabelsFrom(raw?.filterLabels)
    return {
      loadError: false,
      projectCountLabel: `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`,
      filterLabels,
      projects,
    }
  } catch {
    return {loadError: true, projectCountLabel: '', filterLabels: workFilterLabelsFrom(null), projects: []}
  }
}

export type ProjectDetail = {
  name: string
  slug: string
  description: string
  link: string
  githubUrl: string
  trait: ProjectTrait | null
  isClientWork: boolean
  traitNote: string
  builtWith: StackIconRef[]
  howItWorks: HowItWorksStep[]
  photos: Image[]
  details: PortableTextBlock[]
  demo: ProjectDemo | null
  search: SearchText
}

export type ProjectPage = {loadError: boolean; project: ProjectDetail | null}

export async function getProjectPage(slug: string): Promise<ProjectPage> {
  try {
    const raw = await sanityFetch<{
      stackCatalog?: Parameters<typeof stackItemsFrom>[0]
      project?: RawProject | null
    }>(projectPageQuery, {slug})
    const p = raw.project
    const name = text(p?.name)
    const projectSlug = slugFrom(p?.slug)
    if (!p || !name || !projectSlug) return {loadError: false, project: null}
    const stackCatalog = stackItemsFrom(raw.stackCatalog)
    const details = stripTrailingBuiltWithDetails(richTextFrom(p.details))
    return {
      loadError: false,
      project: {
        name,
        slug: projectSlug,
        description: text(p.description),
        link: safeHttpUrlAsTyped(p.link),
        githubUrl: safeHttpUrlAsTyped(p.githubUrl),
        trait: traitFrom(p.trait),
        isClientWork: p.isClientWork === true,
        traitNote: text(p.traitNote),
        builtWith: resolveProjectTech(texts(p.techStack), texts(p.builtWith), stackCatalog),
        howItWorks: howItWorksFrom(p.howItWorks),
        photos: imagesFrom(p.photos),
        details,
        demo: projectDemoFrom(p.demo ?? null),
        search: searchFrom(p.search),
      },
    }
  } catch {
    return {loadError: true, project: null}
  }
}

export async function getProjectSlugs(): Promise<string[]> {
  try {
    const raw = await sanityFetch<ProjectSlugsQueryResult>(projectSlugsQuery)
    return (raw ?? []).map((slug) => slugFrom(slug)).filter(Boolean)
  } catch {
    return []
  }
}

export type WorkflowStep = {_key?: string; title: string; body: string; accent: SignalAccent}

export type StackPage = {
  loadError: boolean
  unifiedStack: StackIconRef[]
  workflowHeading: string
  workflowSteps: WorkflowStep[]
  workflowSourceNote: string
}

export async function getStackPage(): Promise<StackPage> {
  const empty: StackPage = {
    loadError: true,
    unifiedStack: [],
    workflowHeading: '',
    workflowSteps: [],
    workflowSourceNote: '',
  }
  try {
    const raw = await sanityFetch<{
      stackItems?: Array<{_key?: string; name?: string | null; iconSlug?: string | null; section?: string | null}> | null
      workflowHeading?: string | null
      workflowSteps?: Array<{_key?: string; title?: string | null; body?: string | null; accent?: string | null}> | null
      workflowSourceNote?: string | null
    } | null>(skillsPageQuery)
    const workflowSteps: WorkflowStep[] = []
    for (const step of raw?.workflowSteps ?? []) {
      const title = text(step.title)
      const accent = signalAccent(step.accent)
      if (!title || !accent) continue
      workflowSteps.push({_key: step._key, title, body: text(step.body), accent})
    }
    return {
      loadError: false,
      unifiedStack: resolveUnifiedStackItems(raw?.stackItems),
      workflowHeading: text(raw?.workflowHeading),
      workflowSteps,
      workflowSourceNote: text(raw?.workflowSourceNote),
    }
  } catch {
    return empty
  }
}

export type AboutResumeRole = {
  _key?: string
  title: string
  organization: string
  organizationUrl: string
  period: string
}

export type AboutPage = {
  loadError: boolean
  body: PortableTextBlock[]
  photos: Image[]
  roles: AboutResumeRole[]
  education: AboutResumeRole[]
  certifications: Certification[]
}

export async function getAboutPage(): Promise<AboutPage> {
  try {
    const raw = await sanityFetch<{
      body?: PortableTextBlock[] | null
      photos?: RawImage[] | null
      roles?: Parameters<typeof resumeRolesFrom>[0]
      education?: Parameters<typeof resumeRolesFrom>[0]
      certifications?: Array<Raw<{_key: string; name: string; issuer: string; date: string; credentialLinkText: string; credentialUrl: string}>> | null
    } | null>(aboutPageQuery)
    const certifications: Certification[] = []
    for (const c of raw?.certifications ?? []) {
      const name = text(c.name)
      if (!name) continue
      certifications.push({
        _key: c._key ?? undefined,
        name,
        issuer: text(c.issuer),
        date: text(c.date),
        linkText: text(c.credentialLinkText),
        url: httpUrl(c.credentialUrl),
      })
    }
    return {
      loadError: false,
      body: richTextFrom(raw?.body),
      photos: imagesFrom(raw?.photos),
      roles: resumeRolesFrom(raw?.roles),
      education: resumeRolesFrom(raw?.education),
      certifications,
    }
  } catch {
    return {loadError: true, body: [], photos: [], roles: [], education: [], certifications: []}
  }
}

/** About a meter. More digits only make the page heavier. */
const roundPlace = (degrees: number | null | undefined) => degrees == null ? degrees : Number(degrees.toFixed(5))

/** `color` is the photo's main colour, shown in its place until the thumbnail arrives. */
export type GalleryPhoto = Image & {id: string; color?: string; location?: PhotoLocation}

export type PhotosPage = {
  loadError: boolean
  intro: string
  photos: GalleryPhoto[]
}

export async function getPhotosPage(): Promise<PhotosPage> {
  try {
    const raw = await sanityFetch<PhotosPageQueryResult>(photosPageQuery)
    return {
      loadError: false,
      intro: text(raw?.intro),
      photos: (raw?.photos ?? []).flatMap((item, index) => {
        const image = imageFrom(item)
        if (!image) return []
        return [{
          ...image,
          id: String(index), // Short, because the page carries well over a thousand of them.
          ...(item.color && /^#[0-9a-f]{6}$/i.test(item.color) ? {color: item.color} : {}),
          location: photoLocationFrom(roundPlace(item.location?.lat), roundPlace(item.location?.lng), item.locationLabel),
        }]
      }),
    }
  } catch {
    return {loadError: true, intro: '', photos: []}
  }
}

export type PathLookup = {
  rules: Array<{from: string; to: string; permanent: boolean}>
}

export async function getPathLookup(): Promise<PathLookup> {
  try {
    const raw = await sanityFetch<PathLookupQueryResult>(pathLookupQuery)
    return {
      rules: (raw.rules ?? [])
        .map((r) => ({from: text(r.from), to: text(r.to), permanent: r.permanent === true}))
        .filter((r) => r.from && r.to),
    }
  } catch {
    return {rules: []}
  }
}
