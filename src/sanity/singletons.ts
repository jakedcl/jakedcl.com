import {BulbOutlineIcon} from '@sanity/icons/BulbOutline'
import {CaseIcon} from '@sanity/icons/Case'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {EarthGlobeIcon} from '@sanity/icons/EarthGlobe'
import {HomeIcon} from '@sanity/icons/Home'
import {ImagesIcon} from '@sanity/icons/Images'
import {LinkIcon} from '@sanity/icons/Link'
import {SearchIcon} from '@sanity/icons/Search'
import {StarIcon} from '@sanity/icons/Star'
import {UserIcon} from '@sanity/icons/User'
import {defineSingleton} from 'sanity'

/** Documents that exist once. Fixed ids = type names. Archived ones are not in the Studio menu. */
export const SINGLETONS = [
  defineSingleton({documentId: 'myInfo', schemaType: 'myInfo', title: 'My info', icon: UserIcon}),
  defineSingleton({documentId: 'siteGlobals', schemaType: 'siteGlobals', title: 'Menu & site name', icon: EarthGlobeIcon}),
  defineSingleton({documentId: 'homePage', schemaType: 'homePage', title: 'Homepage', icon: HomeIcon}),
  defineSingleton({documentId: 'projectsPage', schemaType: 'projectsPage', title: 'Old Work page (archive)', icon: DocumentTextIcon}),
  defineSingleton({documentId: 'experiencePage', schemaType: 'experiencePage', title: 'Old Experience (archive)', icon: CaseIcon}),
  defineSingleton({documentId: 'skillsPage', schemaType: 'skillsPage', title: 'Stack', icon: BulbOutlineIcon}),
  defineSingleton({documentId: 'aboutPage', schemaType: 'aboutPage', title: 'Old About (archive)', icon: UserIcon}),
  defineSingleton({documentId: 'photosPage', schemaType: 'photosPage', title: 'Photos', icon: ImagesIcon}),
  defineSingleton({documentId: 'caseStudyPage', schemaType: 'caseStudyPage', title: 'Case study (archive)', icon: StarIcon}),
  defineSingleton({documentId: 'seoSettings', schemaType: 'seoSettings', title: 'Search & sharing', icon: SearchIcon}),
  defineSingleton({documentId: 'redirects', schemaType: 'redirects', title: 'Redirects', icon: LinkIcon}),
]

/** Types that only ever have their one fixed document (plus the hidden legacy settings doc). */
export const LOCKED_TYPES: ReadonlySet<string> = new Set([
  ...SINGLETONS.map((s) => s.schemaType),
  'settings',
])
