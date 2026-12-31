import {defineArrayMember, defineField, defineType} from 'sanity'

import PhotoBatchInput from '../components/PhotoBatchInput'
import {richTextField} from './objects'

/** Old fields the site no longer reads. Hidden, so their text is kept without cluttering the form. */
const retired = (fields: Record<string, string>) =>
  Object.entries(fields).map(([name, type]) => defineField({name, type, hidden: true, readOnly: true}))

const retiredStrings = (...names: string[]) =>
  retired(Object.fromEntries(names.map((name) => [name, 'string'])))

const retiredArray = (name: string, of: string) =>
  defineField({name, type: 'array', of: [{type: of}], hidden: true, readOnly: true})

export const myInfoType = defineType({
  name: 'myInfo',
  title: 'My info',
  type: 'document',
  // Locked until the Hub button has filled it: a half-filled copy would blank parts of the site.
  readOnly: ({document}) => !document?._createdAt,
  description: 'Everything about you, in one place. The homepage, About page, Google, and shared links all use it.',
  groups: [
    {name: 'basics', title: 'Basics', default: true},
    {name: 'about', title: 'About page'},
    {name: 'resume', title: 'Jobs & school'},
  ],
  fields: [
    defineField({
      name: 'name',
      title: 'Your name',
      type: 'string',
      group: 'basics',
      description: 'The big name on the homepage. Also used in browser tabs, Google, and shared links.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'What you do',
      type: 'string',
      group: 'basics',
      description: 'A few words, e.g. Full stack software developer. Follows your name in browser tabs and on Google, and shows on the link preview card. Not in the homepage paragraph.',
      validation: (rule) => rule.max(60).warning('Keep it short: Google cuts off long titles.'),
    }),
    defineField({
      name: 'shortBio',
      title: 'Short bio',
      type: 'text',
      rows: 4,
      group: 'basics',
      description: 'The homepage paragraph, one to three sentences. Google and shared links use it too.',
    }),
    defineField({
      name: 'links',
      title: 'Contact links',
      type: 'array',
      group: 'basics',
      description: 'GitHub, LinkedIn, email, phone. Shown in the menu on every page, in this order.',
      of: [defineArrayMember({type: 'siteLink'})],
    }),
    {...richTextField('longBio', 'Long bio', 'The paragraphs at the top of the About page.'), group: 'about'},
    defineField({
      name: 'photos',
      title: 'Photos of you',
      type: 'array',
      group: 'about',
      description: 'Beside your long bio. Drag to reorder.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [defineField({name: 'alt', title: 'Image description (alt text)', type: 'string'})],
        }),
      ],
    }),
    defineField({
      name: 'roles',
      title: 'Jobs',
      type: 'array',
      group: 'resume',
      description: 'Newest first. Drag to reorder.',
      of: [defineArrayMember({type: 'experienceRole'})],
    }),
    defineField({
      name: 'education',
      title: 'Schools',
      type: 'array',
      group: 'resume',
      of: [defineArrayMember({type: 'educationEntry'})],
    }),
    defineField({
      name: 'certifications',
      title: 'Certifications',
      type: 'array',
      group: 'resume',
      of: [defineArrayMember({type: 'certification'})],
    }),
  ],
  preview: {prepare: () => ({title: 'My info'})},
})

export const homePageType = defineType({
  name: 'homePage',
  title: 'Homepage',
  type: 'document',
  description: 'Buttons and headings. Your name and the paragraph come from My info. Projects show here when “Featured on homepage” is on.',
  fields: [
    defineField({name: 'emailMeLabel', title: 'Contact button', type: 'string', description: 'Opens the contact form. Empty hides it.'}),
    defineField({name: 'seeWorkLabel', title: 'See work button', type: 'string', description: 'Goes to the Work page. Empty hides it.'}),
    defineField({name: 'githubLabel', title: 'GitHub button', type: 'string', description: 'Empty shows “GitHub”.'}),
    defineField({name: 'workExplainedHeading', title: 'Projects heading', type: 'string'}),
    defineField({
      name: 'allProjectsLinkLabel',
      title: 'All projects link (optional)',
      type: 'string',
      description: 'A small link beside the projects heading. Empty hides it.',
    }),
    defineField({
      name: 'featuredDetailsLinkLabel',
      title: 'Featured project details link',
      type: 'string',
      description:
        'On the homepage, opens the project page while the rest of the card opens the live site. Empty shows “Details”.',
    }),
    ...retiredStrings('headline', 'mainStackHeading', 'stackPageLinkLabel', 'featureLabel'),
    ...retired({intro: 'text', contactForm: 'contactForm', seo: 'pageSeo'}),
    retiredArray('bio', 'block'),
  ],
  preview: {prepare: () => ({title: 'Homepage'})},
})

export const skillsPageType = defineType({
  name: 'skillsPage',
  title: 'Stack',
  type: 'document',
  description: 'The technology icons on the About page. Projects pick their “Built with” from this list.',
  fieldsets: [
    {name: 'workflow', title: 'AI workflow diagram (optional)', options: {collapsible: true, collapsed: true}},
  ],
  fields: [
    defineField({
      name: 'stackItems',
      title: 'Technologies',
      type: 'array',
      description: 'Drag to reorder.',
      of: [defineArrayMember({type: 'stackItem'})],
    }),
    defineField({name: 'workflowHeading', title: 'Heading', type: 'string', fieldset: 'workflow'}),
    defineField({
      name: 'workflowSteps',
      title: 'Steps',
      type: 'array',
      fieldset: 'workflow',
      of: [defineArrayMember({type: 'workflowStep'})],
    }),
    defineField({name: 'workflowSourceNote', title: 'Small note below', type: 'text', rows: 2, fieldset: 'workflow'}),
    ...retiredStrings('pageName', 'mainStackHeading', 'aroundHeading', 'aiToolsHeading'),
    ...retired({summary: 'text', seo: 'pageSeo'}),
    retiredArray('groups', 'skillGroup'),
  ],
  preview: {prepare: () => ({title: 'Stack'})},
})

export const photosPageType = defineType({
  name: 'photosPage',
  title: 'Photos',
  type: 'document',
  description: 'The photo gallery and map. For big uploads, use the uploader on the Hub.',
  fields: [
    defineField({
      name: 'intro',
      title: 'Intro (optional)',
      type: 'text',
      rows: 3,
      description: 'A short line above the gallery.',
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      type: 'array',
      description: 'Select multiple images from Photos or Files. Keep Location enabled when exporting from iPhone. Drag to reorder, then publish.',
      components: {input: PhotoBatchInput},
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true, metadata: ['blurhash', 'thumbhash', 'lqip', 'palette', 'location']},
          fields: [
            defineField({
              name: 'alt',
              title: 'Image description (alt text)',
              type: 'string',
            }),
            defineField({name: 'caption', title: 'Caption', type: 'string'}),
            defineField({
              name: 'location',
              title: 'Map location',
              type: 'geopoint',
              description: 'Set or correct the pin here. HEIC imports fill this from the original photo when GPS is available.',
            }),
            defineField({
              name: 'locationLabel',
              title: 'Location label',
              type: 'string',
              description:
                'Optional place name on the photo map badge. When empty, the site estimates a town or city from GPS.',
            }),
            defineField({
              name: 'hideLocation',
              title: 'Hide pin on the website',
              type: 'boolean',
              description: 'Removes this photo from the map. To keep its location private, remove GPS metadata before uploading the file.',
            }),
          ],
        }),
      ],
    }),
    ...retiredStrings(
      'pageName',
      'galleryAriaLabel',
      'openPhotoLabel',
      'previousPhotoLabel',
      'nextPhotoLabel',
      'closePhotoLabel',
    ),
    ...retired({showInMenu: 'boolean', seo: 'pageSeo'}),
  ],
  preview: {prepare: () => ({title: 'Photos'})},
})

const menuName = (name: string, title: string, description?: string) =>
  defineField({name, title, type: 'string', ...(description ? {description} : {})})

export const siteGlobalsType = defineType({
  name: 'siteGlobals',
  title: 'Menu & site name',
  type: 'document',
  fields: [
    defineField({
      name: 'bigTitle',
      title: 'Logo text',
      type: 'string',
      description: 'DCL DEV at the top of the menu, on the link preview card, and under the phone home-screen icon.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'menu',
      title: 'Menu names',
      type: 'object',
      // Locked until the Hub button has filled them, see My info.
      readOnly: ({value}) => !value,
      description: 'These are also the headings on the Work and About pages.',
      fields: [
        menuName('overview', 'Homepage'),
        menuName('work', 'Work', 'Empty hides the Work pages.'),
        menuName('photos', 'Photos'),
        menuName('about', 'About', 'Empty hides the About page.'),
      ],
    }),
    ...retiredStrings(
      'name',
      'tagline',
      'notFoundTitle',
      'notFoundBody',
      'notFoundLinkLabel',
      'notFoundHint',
      'newTabNote',
      'navAriaLabel',
      'overviewNavLabel',
      'photosNavLabel',
      'stackNavLabel',
      'mainStackSidebarLabel',
      'contactSidebarLabel',
      'availabilityLine',
      'menuOpenLabel',
      'menuCloseLabel',
    ),
    retiredArray('footerLinks', 'siteLink'),
  ],
  preview: {prepare: () => ({title: 'Menu & site name'})},
})

const pageSearch = (name: string, title: string) =>
  defineField({name, title, type: 'searchText', options: {collapsible: true, collapsed: true}})

export const seoSettingsType = defineType({
  name: 'seoSettings',
  title: 'Search & sharing',
  type: 'document',
  description: 'Google and shared links are filled in from My info and your projects. Change something here only when you want it different.',
  fieldsets: [
    {name: 'card', title: 'Link preview card', description: 'The picture shown when a page is shared. Your logo text, site address, and “What you do” are added for you.'},
    {name: 'advanced', title: 'Advanced', options: {collapsible: true, collapsed: true}},
  ],
  fields: [
    defineField({name: 'cardTopLine', title: 'Top line', type: 'string', fieldset: 'card'}),
    defineField({name: 'cardGreenWord', title: 'Green word', type: 'string', fieldset: 'card', description: 'At the end of the top line, e.g. AVAILABLE.'}),
    defineField({
      name: 'shareImage',
      title: 'Your own picture (optional)',
      type: 'image',
      fieldset: 'card',
      description: '1200 × 630. Replaces the card above on every shared link.',
    }),
    defineField({
      name: 'pages',
      title: 'Different text for a page (optional)',
      type: 'object',
      description: 'Empty boxes are filled in for you. Projects have their own version of this on each project.',
      fields: [
        pageSearch('home', 'Homepage'),
        pageSearch('work', 'Work'),
        pageSearch('photos', 'Photos'),
        pageSearch('about', 'About'),
      ],
    }),
    defineField({
      name: 'siteUrl',
      title: 'Site address',
      type: 'url',
      fieldset: 'advanced',
      description: 'Used in Google results and shared links.',
      validation: (rule) => rule.required().uri({scheme: ['https']}),
    }),
    defineField({
      name: 'allowIndexing',
      title: 'Let Google and other search engines list the site',
      type: 'boolean',
      fieldset: 'advanced',
      initialValue: true,
    }),
    defineField({
      name: 'hiddenPaths',
      title: 'Addresses search engines should skip',
      type: 'array',
      of: [{type: 'string'}],
      fieldset: 'advanced',
      validation: (rule) =>
        rule.custom((value) =>
          (value as string[] | undefined)?.every((p) => p.startsWith('/')) ?? true
            ? true
            : 'Each address starts with /.',
        ),
    }),
    defineField({
      name: 'keywords',
      title: 'Search keywords',
      type: 'array',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      fieldset: 'advanced',
    }),
    ...retiredStrings('cardBottomLine', 'author', 'category', 'siteName', 'shareImageAlt', 'appName', 'appShortName', 'appDescription'),
    ...retired({personSummary: 'text', favicon: 'image'}),
  ],
  preview: {prepare: () => ({title: 'Search & sharing'})},
})
