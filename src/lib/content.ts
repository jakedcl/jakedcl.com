import type {PortableTextBlock} from 'next-sanity'

import {contactFormLabelsFrom, type ContactFormLabels} from '@/lib/contactFormDefaults'
import {photoLocationFrom, type PhotoLocation} from '@/lib/photoLocation'
import {projectDemoFrom, type ProjectDemo} from '@/lib/projectDemo'
import {resolveProjectTech, stripTrailingBuiltWithDetails} from '@/lib/projectTech'
import {
  safeAbsoluteHttpUrl,
  safeHttpUrl,
  safeHttpUrlAsTyped,
  sanitizeHref,
} from '@/lib/safeWeb'
import {type SectionSlug, SECTION_SLUGS} from '@/lib/routes'
import {sanityFetch} from '@/sanity/lib/fetch'
import {
  aboutPageQuery,
  experiencePageQuery,
  photosPageQuery,
  homeQuery,
  pathLookupQuery,
  projectPageQuery,
  projectSlugsQuery,
  projectsPageQuery,
  siteQuery,
  skillsPageQuery,
} from '@/sanity/lib/queries'
import type {PathLookupQueryResult, PhotosPageQueryResult, ProjectSlugsQueryResult} from '@/sanity/sanity.types'

/*
 * Every word on the site comes from Studio through these loaders. Values are
 * trimmed; an empty field stays empty and the page leaves that element out.
 * There are no fallback strings here.
 */

type Raw<T> = {[K in keyof T]?: T[K] | null}

export type Link = {_key?: string; label: string; href: string}
export type Image = {url: string; alt: string; caption: string; width?: number; height?: number; hotspot?: {x: number; y: number}}
export type Seo = {title: string; description: string; shareTitle: string; shareDescription: string}
export type Role = {_key?: string; title: string; organization: string; organizationUrl: string; period: string; bullets: string[]; hideBehindSeeMore?: boolean}
export type Certification = {_key?: string; name: string; issuer: string; date: string; linkText: string; url: string}
export type SkillGroup = {_key?: string; label: string; items: string[]}
export type NavLabels = Record<SectionSlug, string>

export type SiteChrome = {
  overviewNavLabel: string
  stackNavLabel: string
  mainStackSidebarLabel: string
  contactSidebarLabel: string
  availabilityLine: string
  menuOpenLabel: string
  menuCloseLabel: string
}

export type StackIconRef = {_key?: string; name: string; iconSlug: string; roleLabel?: string}

export type SignalAccent = 'yellow' | 'blue' | 'red' | 'green'

export type HowItWorksStep = {
  _key?: string
  title: string
  body: string
  iconSlug: string
  accent: SignalAccent
}

export type Site = SiteChrome & {
  loadError: boolean
  bigTitle: string
  name: string
  tagline: string
  footerLinks: Link[]
  newTabNote: string
  navAriaLabel: string
  notFoundTitle: string
  notFoundBody: string
  notFoundLinkLabel: string
  notFoundHint: string
  photosNavLabel: string
  sidebarMainStack: StackIconRef[]
  nav: NavLabels
  siteUrl: string
  allowIndexing: boolean
  hiddenPaths: string[]
  personSummary: string
  keywords: string[]
  author: string
  category: string
  siteName: string
  shareImage: Image | null
  shareImageAlt: string
  cardTopLine: string
  cardGreenWord: string
  cardBottomLine: string
  appName: string
  appShortName: string
  appDescription: string
  homeSeo: Seo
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

function seoFrom(raw: Raw<Seo> | null | undefined): Seo {
  return {
    title: text(raw?.title),
    description: text(raw?.description),
    shareTitle: text(raw?.shareTitle),
    shareDescription: text(raw?.shareDescription),
  }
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

function plainTextFromBlocks(blocks: PortableTextBlock[]): string {
  const parts: string[] = []
  for (const block of blocks) {
    if (block._type !== 'block' || !Array.isArray(block.children)) continue
    for (const child of block.children) {
      if (child && typeof child === 'object' && 'text' in child && typeof child.text === 'string') {
        const piece = child.text.trim()
        if (piece) parts.push(piece)
      }
    }
  }
  return parts.join(' ')
}

/** Display default when Site-wide “Your name” is still empty in the dataset. */
export const HOME_HERO_NAME_FALLBACK = 'Jake DeCore-Lurker'

export function homeHeroName(name: string): string {
  const trimmed = name.trim()
  return trimmed || HOME_HERO_NAME_FALLBACK
}

/** Join homepage hero caption lines without awkward duplication or missing punctuation. */
export function homeHeroLede(parts: {
  tagline: string
  headline: string
  intro: string
}): string {
  const tagline = parts.tagline.trim()
  const headline = parts.headline.trim()
  const intro = parts.intro.trim()

  const joinSentences = (left: string, right: string) => {
    if (!left) return right
    if (!right) return left
    const sep = /[.!?…]$/.test(left) ? ' ' : '. '
    return `${left}${sep}${right}`
  }

  return joinSentences(tagline, joinSentences(headline, intro))
}

/** When dedicated hero fields are empty, split published home bio at the first sentence. */
function heroFromBio(blocks: PortableTextBlock[]): {headline: string; intro: string} {
  const plain = plainTextFromBlocks(blocks)
  if (!plain) return {headline: '', intro: ''}
  const periodSpace = plain.indexOf('. ')
  if (periodSpace === -1) return {headline: plain, intro: ''}
  return {
    headline: plain.slice(0, periodSpace + 1).trim(),
    intro: plain.slice(periodSpace + 2).trim(),
  }
}

function skillGroupsFrom(
  value: Array<{_key?: string; label?: string | null; items?: Array<string | null> | null}> | null | undefined,
): SkillGroup[] {
  const groups: SkillGroup[] = []
  for (const group of value ?? []) {
    const label = text(group.label)
    const items = texts(group.items)
    if (!label || items.length === 0) continue
    groups.push({_key: group._key, label, items})
  }
  return groups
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

/** Phone, email, and GitHub profile from Site-wide footer links (homepage contact row). */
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

function rolesFrom(
  value: Array<Raw<Omit<Role, 'hideBehindSeeMore'>> & {bullets?: Array<string | null> | null; hideBehindSeeMore?: boolean | null}> | null | undefined,
): Role[] {
  const roles: Role[] = []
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
      bullets: texts(role.bullets),
      ...(role.hideBehindSeeMore === true ? {hideBehindSeeMore: true} : {}),
    })
  }
  return roles
}

export const EMPTY_SEO: Seo = {title: '', description: '', shareTitle: '', shareDescription: ''}

function stackItemsFrom(
  value: Array<{_key?: string; name?: string | null; iconSlug?: string | null; roleLabel?: string | null}> | null | undefined,
): StackIconRef[] {
  const items: StackIconRef[] = []
  for (const item of value ?? []) {
    const name = text(item.name)
    if (!name) continue
    const iconSlug = text(item.iconSlug)
    items.push({_key: item._key, name, iconSlug, roleLabel: text(item.roleLabel) || undefined})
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

const EMPTY_SITE: Site = {
  loadError: false,
  overviewNavLabel: '',
  stackNavLabel: '',
  mainStackSidebarLabel: '',
  contactSidebarLabel: '',
  availabilityLine: '',
  menuOpenLabel: '',
  menuCloseLabel: '',
  bigTitle: '',
  name: '',
  tagline: '',
  footerLinks: [],
  newTabNote: '',
  navAriaLabel: '',
  notFoundTitle: '',
  notFoundBody: '',
  notFoundLinkLabel: '',
  notFoundHint: '',
  photosNavLabel: '',
  sidebarMainStack: [],
  nav: {work: '', stack: '', about: ''},
  siteUrl: '',
  allowIndexing: false,
  hiddenPaths: [],
  personSummary: '',
  keywords: [],
  author: '',
  category: '',
  siteName: '',
  shareImage: null,
  shareImageAlt: '',
  cardTopLine: '',
  cardGreenWord: '',
  cardBottomLine: '',
  appName: '',
  appShortName: '',
  appDescription: '',
  homeSeo: EMPTY_SEO,
}

type RawSite = {
  globals?: (Raw<Omit<Site, 'footerLinks' | 'sidebarMainStack'>> & {footerLinks?: Array<Raw<Link>> | null}) | null
  nav?: Raw<{
    projects?: string | null
    stack?: string | null
    about?: string | null
  }> | null
  sidebarStack?: Parameters<typeof stackItemsFrom>[0]
  photosNav?: Raw<{label?: string | null}> | null
  seo?: (Raw<Omit<Site, 'shareImage' | 'hiddenPaths' | 'keywords'>> & {
    shareImage?: RawImage
    hiddenPaths?: Array<string | null> | null
    keywords?: Array<string | null> | null
  }) | null
  homeSeo?: Raw<Seo> | null
}

export async function getSite(): Promise<Site> {
  let raw: RawSite | null
  try {
    raw = await sanityFetch<RawSite | null>(siteQuery)
  } catch {
    return {...EMPTY_SITE, loadError: true}
  }
  const g = raw?.globals ?? {}
  const s = raw?.seo ?? {}
  const nav = {} as NavLabels
  const navRaw = raw?.nav
  for (const slug of SECTION_SLUGS) {
    const queryKey = slug === 'work' ? 'projects' : slug
    const pageLabel = text(navRaw?.[queryKey as keyof typeof navRaw])
    if (slug === 'stack') {
      nav.stack = text(g.stackNavLabel) || pageLabel
    } else {
      nav[slug] = pageLabel
    }
  }
  return {
    loadError: false,
    overviewNavLabel: text(g.overviewNavLabel),
    stackNavLabel: text(g.stackNavLabel),
    mainStackSidebarLabel: text(g.mainStackSidebarLabel),
    contactSidebarLabel: text(g.contactSidebarLabel),
    availabilityLine: text(g.availabilityLine),
    menuOpenLabel: text(g.menuOpenLabel),
    menuCloseLabel: text(g.menuCloseLabel),
    bigTitle: text(g.bigTitle),
    name: text(g.name),
    tagline: text(g.tagline),
    footerLinks: linksFrom(g.footerLinks),
    newTabNote: text(g.newTabNote),
    navAriaLabel: text(g.navAriaLabel),
    sidebarMainStack: stackItemsFrom(raw?.sidebarStack),
    notFoundTitle: text(g.notFoundTitle),
    notFoundBody: text(g.notFoundBody),
    notFoundLinkLabel: text(g.notFoundLinkLabel),
    notFoundHint: text(g.notFoundHint),
    photosNavLabel: text(raw?.photosNav?.label),
    nav,
    siteUrl: siteUrlFrom(s.siteUrl),
    allowIndexing: s.allowIndexing === true,
    hiddenPaths: texts(s.hiddenPaths).filter((p) => p.startsWith('/')),
    personSummary: text(s.personSummary),
    keywords: texts(s.keywords),
    author: text(s.author),
    category: text(s.category),
    siteName: text(s.siteName),
    shareImage: imageFrom(s.shareImage),
    shareImageAlt: text(s.shareImageAlt),
    cardTopLine: text(s.cardTopLine),
    cardGreenWord: text(s.cardGreenWord),
    cardBottomLine: text(s.cardBottomLine),
    appName: text(s.appName),
    appShortName: text(s.appShortName),
    appDescription: text(s.appDescription),
    homeSeo: seoFrom(raw?.homeSeo),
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
  headline: string
  intro: string
  emailMeLabel: string
  contactForm: ContactFormLabels
  seeWorkLabel: string
  githubLabel: string
  mainStackHeading: string
  stackPageLinkLabel: string
  workExplainedHeading: string
  allProjectsLinkLabel: string
  mainStack: StackIconRef[]
  featured: FeaturedProject[]
}

export type ProjectTrait = 'business' | 'maps' | 'creative'

const PROJECT_TRAITS = new Set<ProjectTrait>(['business', 'maps', 'creative'])

function traitFrom(value: string | null | undefined): ProjectTrait | null {
  const trimmed = text(value)
  return PROJECT_TRAITS.has(trimmed as ProjectTrait) ? (trimmed as ProjectTrait) : null
}

export type WorkFilterLabels = {
  traitFilterAllLabel: string
  traitFilterBusinessLabel: string
  traitFilterMapsLabel: string
  traitFilterCreativeLabel: string
  traitFilterClientWorkLabel: string
  traitClientBadgeLabel: string
  traitFilterAriaLabel: string
  traitFilterEmptyMessage: string
}

type RawWorkFilterLabels = Raw<WorkFilterLabels>

function workFilterLabelsFrom(raw: RawWorkFilterLabels | null | undefined): WorkFilterLabels {
  const l = raw ?? {}
  return {
    traitFilterAllLabel: text(l.traitFilterAllLabel),
    traitFilterBusinessLabel: text(l.traitFilterBusinessLabel),
    traitFilterMapsLabel: text(l.traitFilterMapsLabel),
    traitFilterCreativeLabel: text(l.traitFilterCreativeLabel),
    traitFilterClientWorkLabel: text(l.traitFilterClientWorkLabel),
    traitClientBadgeLabel: text(l.traitClientBadgeLabel),
    traitFilterAriaLabel: text(l.traitFilterAriaLabel),
    traitFilterEmptyMessage: text(l.traitFilterEmptyMessage),
  }
}

const EMPTY_WORK_FILTER_LABELS: WorkFilterLabels = {
  traitFilterAllLabel: '',
  traitFilterBusinessLabel: '',
  traitFilterMapsLabel: '',
  traitFilterCreativeLabel: '',
  traitFilterClientWorkLabel: '',
  traitClientBadgeLabel: '',
  traitFilterAriaLabel: '',
  traitFilterEmptyMessage: '',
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
  seo?: Raw<Seo> | null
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
      headline?: string | null
      intro?: string | null
      bio?: PortableTextBlock[] | null
      emailMeLabel?: string | null
      contactForm?: Parameters<typeof contactFormLabelsFrom>[0]
      seeWorkLabel?: string | null
      githubLabel?: string | null
      mainStackHeading?: string | null
      stackPageLinkLabel?: string | null
      workExplainedHeading?: string | null
      allProjectsLinkLabel?: string | null
      mainStack?: Parameters<typeof stackItemsFrom>[0]
      featured?: RawProject[] | null
    } | null>(homeQuery)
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
    let headline = text(raw?.headline)
    let intro = text(raw?.intro)
    if (!headline && !intro) {
      const fromBio = heroFromBio(richTextFrom(raw?.bio))
      headline = fromBio.headline
      intro = fromBio.intro
    }
    return {
      loadError: false,
      headline,
      intro,
      emailMeLabel: text(raw?.emailMeLabel),
      contactForm: contactFormLabelsFrom(raw?.contactForm, text),
      seeWorkLabel: text(raw?.seeWorkLabel),
      githubLabel: text(raw?.githubLabel) || 'GitHub',
      mainStackHeading: text(raw?.mainStackHeading),
      stackPageLinkLabel: text(raw?.stackPageLinkLabel),
      workExplainedHeading: text(raw?.workExplainedHeading),
      allProjectsLinkLabel: text(raw?.allProjectsLinkLabel),
      mainStack: stackItemsFrom(raw?.mainStack),
      featured,
    }
  } catch {
    return {
      loadError: true,
      headline: '',
      intro: '',
      emailMeLabel: '',
      contactForm: contactFormLabelsFrom(null, () => ''),
      seeWorkLabel: '',
      githubLabel: 'GitHub',
      mainStackHeading: '',
      stackPageLinkLabel: '',
      workExplainedHeading: '',
      allProjectsLinkLabel: '',
      mainStack: [],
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
  pageName: string
  seo: Seo
  visitSiteLabel: string
  sourceLabel: string
  projectCountLabel: string
  builtWithHeading: string
  howItWorksHeading: string
  detailsLinkLabel: string
  filterLabels: WorkFilterLabels
  projects: ProjectRow[]
}

export async function getProjectsPage(): Promise<ProjectsPage> {
  try {
    const raw = await sanityFetch<{
      page?: {
        pageName?: string | null
        visitSiteLabel?: string | null
        sourceLabel?: string | null
        projectCountLabel?: string | null
        builtWithHeading?: string | null
        howItWorksHeading?: string | null
        detailsLinkLabel?: string | null
        seo?: Raw<Seo> | null
      } & RawWorkFilterLabels | null
      projects?: RawProject[] | null
    }>(projectsPageQuery)
    const filterLabels = workFilterLabelsFrom(raw.page)
    return {
      loadError: false,
      pageName: text(raw.page?.pageName),
      seo: seoFrom(raw.page?.seo),
      visitSiteLabel: text(raw.page?.visitSiteLabel),
      sourceLabel: text(raw.page?.sourceLabel),
      projectCountLabel: text(raw.page?.projectCountLabel),
      builtWithHeading: text(raw.page?.builtWithHeading),
      howItWorksHeading: text(raw.page?.howItWorksHeading),
      detailsLinkLabel: text(raw.page?.detailsLinkLabel),
      filterLabels,
      projects: (raw.projects ?? []).map(projectRowFrom).filter((p): p is ProjectRow => p !== null && Boolean(p.slug)),
    }
  } catch {
    return {
      loadError: true,
      pageName: '',
      seo: EMPTY_SEO,
      visitSiteLabel: '',
      sourceLabel: '',
      projectCountLabel: '',
      builtWithHeading: '',
      howItWorksHeading: '',
      detailsLinkLabel: '',
      filterLabels: EMPTY_WORK_FILTER_LABELS,
      projects: [],
    }
  }
}

export type ProjectPageLabels = {
  pageName: string
  visitSiteLabel: string
  sourceLabel: string
  galleryAriaLabel: string
  openPhotoLabel: string
  previousPhotoLabel: string
  nextPhotoLabel: string
  closePhotoLabel: string
  projectCountLabel: string
  builtWithHeading: string
  howItWorksHeading: string
  detailsLinkLabel: string
  filterLabels: WorkFilterLabels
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
  seo: Seo
}

export type ProjectPage = {loadError: boolean; labels: ProjectPageLabels; project: ProjectDetail | null}

const EMPTY_PROJECT_LABELS: ProjectPageLabels = {
  pageName: '',
  visitSiteLabel: '',
  sourceLabel: '',
  galleryAriaLabel: '',
  openPhotoLabel: '',
  previousPhotoLabel: '',
  nextPhotoLabel: '',
  closePhotoLabel: '',
  projectCountLabel: '',
  builtWithHeading: '',
  howItWorksHeading: '',
  detailsLinkLabel: '',
  filterLabels: EMPTY_WORK_FILTER_LABELS,
}

type RawProjectPageDoc = Omit<Raw<ProjectPageLabels>, 'filterLabels'> & RawWorkFilterLabels

export async function getProjectPage(slug: string): Promise<ProjectPage> {
  try {
    const raw = await sanityFetch<{
      page?: RawProjectPageDoc | null
      stackCatalog?: Parameters<typeof stackItemsFrom>[0]
      project?: RawProject | null
    }>(projectPageQuery, {slug})
    const l = raw.page ?? {}
    const labels: ProjectPageLabels = {
      pageName: text(l.pageName),
      visitSiteLabel: text(l.visitSiteLabel),
      sourceLabel: text(l.sourceLabel),
      galleryAriaLabel: text(l.galleryAriaLabel),
      openPhotoLabel: text(l.openPhotoLabel),
      previousPhotoLabel: text(l.previousPhotoLabel),
      nextPhotoLabel: text(l.nextPhotoLabel),
      closePhotoLabel: text(l.closePhotoLabel),
      projectCountLabel: text(l.projectCountLabel),
      builtWithHeading: text(l.builtWithHeading),
      howItWorksHeading: text(l.howItWorksHeading),
      detailsLinkLabel: text(l.detailsLinkLabel),
      filterLabels: workFilterLabelsFrom(l),
    }
    const p = raw.project
    const name = text(p?.name)
    const projectSlug = slugFrom(p?.slug)
    if (!p || !name || !projectSlug) return {loadError: false, labels, project: null}
    const stackCatalog = stackItemsFrom(raw.stackCatalog)
    const details = stripTrailingBuiltWithDetails(richTextFrom(p.details))
    return {
      loadError: false,
      labels,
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
        seo: seoFrom(p.seo),
      },
    }
  } catch {
    return {loadError: true, labels: EMPTY_PROJECT_LABELS, project: null}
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

export type ExperiencePage = {
  loadError: boolean
  pageName: string
  seo: Seo
  roles: Role[]
  seeMoreLabel: string
  seeLessLabel: string
  educationHeading: string
  education: Role[]
  certificationsHeading: string
  certifications: Certification[]
}

export async function getExperiencePage(): Promise<ExperiencePage> {
  try {
    const raw = await sanityFetch<{
      pageName?: string | null
      seo?: Raw<Seo> | null
      roles?: Parameters<typeof rolesFrom>[0]
      seeMoreLabel?: string | null
      seeLessLabel?: string | null
      educationHeading?: string | null
      education?: Parameters<typeof rolesFrom>[0]
      certificationsHeading?: string | null
      certifications?: Array<Raw<{_key: string; name: string; issuer: string; date: string; credentialLinkText: string; credentialUrl: string}>> | null
    } | null>(experiencePageQuery)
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
      pageName: text(raw?.pageName),
      seo: seoFrom(raw?.seo),
      roles: rolesFrom(raw?.roles),
      seeMoreLabel: text(raw?.seeMoreLabel),
      seeLessLabel: text(raw?.seeLessLabel),
      educationHeading: text(raw?.educationHeading),
      education: rolesFrom(raw?.education),
      certificationsHeading: text(raw?.certificationsHeading),
      certifications,
    }
  } catch {
    return {loadError: true, pageName: '', seo: EMPTY_SEO, roles: [], seeMoreLabel: '', seeLessLabel: '', educationHeading: '', education: [], certificationsHeading: '', certifications: []}
  }
}

export type WorkflowStep = {_key?: string; title: string; body: string; accent: SignalAccent}

export type StackPage = {
  loadError: boolean
  pageName: string
  seo: Seo
  summary: string
  mainStackHeading: string
  aroundHeading: string
  aiToolsHeading: string
  mainStack: StackIconRef[]
  aroundStack: StackIconRef[]
  aiTools: StackIconRef[]
  workflowHeading: string
  workflowSteps: WorkflowStep[]
  workflowSourceNote: string
  legacyGroups: SkillGroup[]
}

export async function getStackPage(): Promise<StackPage> {
  const empty: StackPage = {
    loadError: true,
    pageName: '',
    seo: EMPTY_SEO,
    summary: '',
    mainStackHeading: '',
    aroundHeading: '',
    aiToolsHeading: '',
    mainStack: [],
    aroundStack: [],
    aiTools: [],
    workflowHeading: '',
    workflowSteps: [],
    workflowSourceNote: '',
    legacyGroups: [],
  }
  try {
    const raw = await sanityFetch<{
      pageName?: string | null
      seo?: Raw<Seo> | null
      summary?: string | null
      mainStackHeading?: string | null
      aroundHeading?: string | null
      aiToolsHeading?: string | null
      groups?: Array<{_key?: string; label?: string | null; items?: Array<string | null> | null}> | null
      stackItems?: Array<{_key?: string; name?: string | null; iconSlug?: string | null; roleLabel?: string | null; section?: string | null}> | null
      workflowHeading?: string | null
      workflowSteps?: Array<{_key?: string; title?: string | null; body?: string | null; accent?: string | null}> | null
      workflowSourceNote?: string | null
    } | null>(skillsPageQuery)
    const all = raw?.stackItems ?? []
    const bySection = (section: string) =>
      stackItemsFrom(all.filter((item) => text(item.section) === section))
    const workflowSteps: WorkflowStep[] = []
    for (const step of raw?.workflowSteps ?? []) {
      const title = text(step.title)
      const accent = signalAccent(step.accent)
      if (!title || !accent) continue
      workflowSteps.push({_key: step._key, title, body: text(step.body), accent})
    }
    return {
      loadError: false,
      pageName: text(raw?.pageName),
      seo: seoFrom(raw?.seo),
      summary: text(raw?.summary),
      mainStackHeading: text(raw?.mainStackHeading),
      aroundHeading: text(raw?.aroundHeading),
      aiToolsHeading: text(raw?.aiToolsHeading),
      mainStack: bySection('main'),
      aroundStack: bySection('around'),
      aiTools: bySection('ai'),
      workflowHeading: text(raw?.workflowHeading),
      workflowSteps,
      workflowSourceNote: text(raw?.workflowSourceNote),
      legacyGroups: skillGroupsFrom(raw?.groups),
    }
  } catch {
    return empty
  }
}

/** @deprecated Use getStackPage */
export const getSkillsPage = getStackPage

export type AboutResumeRole = {
  _key?: string
  title: string
  organization: string
  organizationUrl: string
  period: string
}

export type AboutPage = {
  loadError: boolean
  pageName: string
  seo: Seo
  body: PortableTextBlock[]
  experienceHeading: string
  educationHeading: string
  certificationsHeading: string
  stackStripHeading: string
  stackStripLinkLabel: string
  photoColumnLinkLabel: string
  photoColumnLinkHref: string
  photos: Image[]
  roles: AboutResumeRole[]
  education: AboutResumeRole[]
  certifications: Certification[]
  mainStack: StackIconRef[]
}

export async function getAboutPage(): Promise<AboutPage> {
  const empty: AboutPage = {
    loadError: true,
    pageName: '',
    seo: EMPTY_SEO,
    body: [],
    experienceHeading: '',
    educationHeading: '',
    certificationsHeading: '',
    stackStripHeading: '',
    stackStripLinkLabel: '',
    photoColumnLinkLabel: '',
    photoColumnLinkHref: '',
    photos: [],
    roles: [],
    education: [],
    certifications: [],
    mainStack: [],
  }
  try {
    const raw = await sanityFetch<{
      about?: {
        pageName?: string | null
        seo?: Raw<Seo> | null
        body?: PortableTextBlock[] | null
        experienceHeading?: string | null
        educationHeading?: string | null
        certificationsHeading?: string | null
        stackStripHeading?: string | null
        stackStripLinkLabel?: string | null
        photoColumnLinkLabel?: string | null
        photoColumnLinkHref?: string | null
        photos?: RawImage[] | null
      } | null
      experience?: {
        roles?: Array<{
          _key?: string
          title?: string | null
          organization?: string | null
          organizationUrl?: string | null
          period?: string | null
        }> | null
        educationHeading?: string | null
        education?: Parameters<typeof rolesFrom>[0]
        certificationsHeading?: string | null
        certifications?: Array<Raw<{_key: string; name: string; issuer: string; date: string; credentialLinkText: string; credentialUrl: string}>> | null
      } | null
      mainStack?: Parameters<typeof stackItemsFrom>[0]
    }>(aboutPageQuery)
    const about = raw.about ?? {}
    const experience = raw.experience ?? {}
    const resumeRoles: AboutResumeRole[] = []
    for (const role of experience.roles ?? []) {
      const title = text(role.title)
      const organization = text(role.organization)
      if (!title || !organization) continue
      resumeRoles.push({
        _key: role._key,
        title,
        organization,
        organizationUrl: httpUrl(role.organizationUrl),
        period: text(role.period),
      })
    }
    const education: AboutResumeRole[] = []
    for (const entry of rolesFrom(experience.education)) {
      education.push({
        _key: entry._key,
        title: entry.title,
        organization: entry.organization,
        organizationUrl: entry.organizationUrl,
        period: entry.period,
      })
    }
    const certifications: Certification[] = []
    for (const c of experience.certifications ?? []) {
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
      pageName: text(about.pageName),
      seo: seoFrom(about.seo),
      body: richTextFrom(about.body),
      experienceHeading: text(about.experienceHeading),
      educationHeading: text(about.educationHeading) || text(experience.educationHeading),
      certificationsHeading:
        text(about.certificationsHeading) || text(experience.certificationsHeading),
      stackStripHeading: text(about.stackStripHeading),
      stackStripLinkLabel: text(about.stackStripLinkLabel),
      photoColumnLinkLabel: (() => {
        const label = text(about.photoColumnLinkLabel)
        const href = sanitizeHref(about.photoColumnLinkHref)
        return label && href ? label : ''
      })(),
      photoColumnLinkHref: (() => {
        const label = text(about.photoColumnLinkLabel)
        const href = sanitizeHref(about.photoColumnLinkHref)
        return label && href ? href : ''
      })(),
      photos: imagesFrom(about.photos),
      roles: resumeRoles,
      education,
      certifications,
      mainStack: stackItemsFrom(raw.mainStack),
    }
  } catch {
    return empty
  }
}

export type PhotosPageLabels = {
  galleryAriaLabel: string
  openPhotoLabel: string
  previousPhotoLabel: string
  nextPhotoLabel: string
  closePhotoLabel: string
}

export type GalleryPhoto = Image & {id: string; location?: PhotoLocation}

export type PhotosPage = {
  loadError: boolean
  pageName: string
  intro: string
  seo: Seo
  photos: GalleryPhoto[]
  labels: PhotosPageLabels
}

const EMPTY_PHOTOS_LABELS: PhotosPageLabels = {
  galleryAriaLabel: '',
  openPhotoLabel: '',
  previousPhotoLabel: '',
  nextPhotoLabel: '',
  closePhotoLabel: '',
}

export async function getPhotosPage(): Promise<PhotosPage> {
  try {
    const raw = await sanityFetch<PhotosPageQueryResult>(photosPageQuery)
    return {
      loadError: false,
      pageName: text(raw?.pageName),
      intro: text(raw?.intro),
      seo: seoFrom(raw?.seo),
      photos: (raw?.photos ?? []).flatMap((item, index) => {
        const image = imageFrom(item)
        if (!image) return []
        return [{
          ...image,
          id: item._key ?? `${image.url}-${index}`,
          location: photoLocationFrom(item.location?.lat, item.location?.lng, item.locationLabel),
        }]
      }),
      labels: {
        galleryAriaLabel: text(raw?.galleryAriaLabel),
        openPhotoLabel: text(raw?.openPhotoLabel),
        previousPhotoLabel: text(raw?.previousPhotoLabel),
        nextPhotoLabel: text(raw?.nextPhotoLabel),
        closePhotoLabel: text(raw?.closePhotoLabel),
      },
    }
  } catch {
    return {
      loadError: true,
      pageName: '',
      intro: '',
      seo: EMPTY_SEO,
      photos: [],
      labels: EMPTY_PHOTOS_LABELS,
    }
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
