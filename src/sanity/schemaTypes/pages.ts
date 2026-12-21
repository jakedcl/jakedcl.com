import {defineArrayMember, defineField, defineType} from 'sanity'

import PhotoBatchInput from '../components/PhotoBatchInput'
import {richTextField} from './objects'

const pageName = (section: string) =>
  defineField({
    name: 'pageName',
    title: 'Page name',
    type: 'string',
    description: `The ${section} button in the menu on every page. Leave empty to hide the ${section} page entirely.`,
    validation: (rule) => rule.required().warning(`Empty hides the ${section} page and its menu button.`),
  })

const seo = defineField({
  name: 'seo',
  title: 'Search & sharing for this page',
  type: 'pageSeo',
  description: 'Not shown on the page. What Google, browser tabs, and shared-link previews show for this page.',
})

export const siteGlobalsType = defineType({
  name: 'siteGlobals',
  title: 'Site-wide',
  type: 'document',
  description: 'Things that show on every page. Set them once here.',
  fieldsets: [
    {name: 'notFound', title: '“Page not found” page', description: 'Shown for an address that does not exist.'},
    {
      name: 'accessibility',
      title: 'Screen-reader text',
      description: 'Not visible on screen. Read aloud by screen readers.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    defineField({
      name: 'bigTitle',
      title: 'Big title',
      type: 'string',
      description:
        'The big typed-out brand, e.g. JAKE DCL — in the sidebar and mobile header on pages other than Overview. Also the big words on the generated link-preview card.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'name',
      title: 'Your name',
      type: 'string',
      description:
        'Full name on the homepage hero (typed-out h1 with globe). Also your name for Google and structured data.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      description: 'Short status line woven into the homepage hero caption under your name.',
      validation: (rule) => rule.max(60).warning('Long taglines wrap on phones.'),
    }),
    defineField({
      name: 'footerLinks',
      title: 'Footer links',
      type: 'array',
      description: 'Contact and social links at the bottom of every portfolio page, in this order.',
      of: [defineArrayMember({type: 'siteLink'})],
    }),
    defineField({name: 'notFoundTitle', title: 'Heading', type: 'string', fieldset: 'notFound'}),
    defineField({name: 'notFoundBody', title: 'Text', type: 'string', fieldset: 'notFound'}),
    defineField({name: 'notFoundLinkLabel', title: 'Link back home', type: 'string', fieldset: 'notFound'}),
    defineField({
      name: 'notFoundHint',
      title: 'Hint under the text',
      type: 'string',
      fieldset: 'notFound',
      description: 'Small line that tells people the broken globe can be clicked to put it back together. Also the label for the keyboard button. Leave empty to show no hint.',
    }),
    defineField({
      name: 'newTabNote',
      title: 'Note on links that open a new tab',
      type: 'string',
      fieldset: 'accessibility',
      description: 'Read after any link that opens in a new tab, e.g. (opens in a new tab).',
    }),
    defineField({
      name: 'navAriaLabel',
      title: 'Name of the menu',
      type: 'string',
      fieldset: 'accessibility',
      description: 'What screen readers call the sidebar menu, e.g. Site sections.',
    }),
    defineField({
      name: 'overviewNavLabel',
      title: 'Overview menu label',
      type: 'string',
      description: 'Sidebar label for the homepage (/).',
    }),
    defineField({
      name: 'photosNavLabel',
      title: 'Photos menu label',
      type: 'string',
      description:
        'Sidebar and mobile menu label for /photos. If empty, the Photos page name from the Photos document is used, then “Photos”.',
    }),
    defineField({
      name: 'stackNavLabel',
      title: 'Stack section heading (About)',
      type: 'string',
      description:
        'Heading for the Stack icon grid on /about#stack. If empty, the Stack document’s Page name is used.',
    }),
    defineField({
      name: 'mainStackSidebarLabel',
      title: 'Sidebar “Main stack” label',
      type: 'string',
      description: 'Small heading above the icon grid in the sidebar.',
    }),
    defineField({
      name: 'contactSidebarLabel',
      title: 'Sidebar “Contact” label',
      type: 'string',
      description: 'Small heading above contact links in the sidebar.',
    }),
    defineField({
      name: 'availabilityLine',
      title: 'Availability line',
      type: 'string',
      description: 'Short status in the sidebar, e.g. Currently seeking a full-time role.',
    }),
    defineField({
      name: 'menuOpenLabel',
      title: 'Mobile menu button',
      type: 'string',
      fieldset: 'accessibility',
      description: 'Label on the button that opens the sidebar on phones.',
    }),
    defineField({
      name: 'menuCloseLabel',
      title: 'Mobile menu close button',
      type: 'string',
      fieldset: 'accessibility',
      description: 'Label on the button that closes the sidebar on phones.',
    }),
  ],
  preview: {prepare: () => ({title: 'Site-wide'})},
})

export const homePageType = defineType({
  name: 'homePage',
  title: 'Homepage',
  type: 'document',
  description: 'Everything on jakedcl.com/. The big title, your name, tagline, and footer links are under Site-wide.',
  fieldsets: [
    {
      name: 'hero',
      title: 'Overview hero',
      description: 'The top of the homepage (Overview).',
    },
    {
      name: 'sections',
      title: 'Homepage sections',
      description: 'Main stack and Work, explained blocks below the hero.',
    },
    {
      name: 'feature',
      title: 'Featured work (legacy)',
      description: 'No longer shown on the homepage. Use “Featured on homepage” on work items for the Work, explained block.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    defineField({
      name: 'headline',
      title: 'Headline',
      type: 'string',
      fieldset: 'hero',
      description: 'Lead sentence in the homepage hero caption (shown under the big title from Site-wide).',
    }),
    defineField({
      name: 'intro',
      title: 'Intro paragraph',
      type: 'text',
      rows: 3,
      fieldset: 'hero',
      description: 'Rest of the homepage hero caption, combined with Headline and Site-wide tagline.',
    }),
    defineField({
      name: 'emailMeLabel',
      title: 'Contact button',
      type: 'string',
      fieldset: 'hero',
      description: 'Opens the contact form on the homepage.',
    }),
    defineField({
      name: 'contactForm',
      title: 'Contact form',
      type: 'contactForm',
      fieldset: 'hero',
      description: 'Labels and messages for the homepage contact modal.',
    }),
    defineField({
      name: 'seeWorkLabel',
      title: 'See work button',
      type: 'string',
      fieldset: 'hero',
      description: 'Links to /work.',
    }),
    defineField({
      name: 'githubLabel',
      title: 'GitHub button',
      type: 'string',
      fieldset: 'hero',
      description: 'Opens github.com/jakedcl in a new tab. Leave empty to use “GitHub”.',
    }),
    defineField({
      name: 'mainStackHeading',
      title: 'Main stack heading',
      type: 'string',
      fieldset: 'sections',
    }),
    defineField({
      name: 'stackPageLinkLabel',
      title: 'Link to Stack page',
      type: 'string',
      fieldset: 'sections',
      description: 'Deprecated — no longer shown on the homepage.',
      hidden: true,
    }),
    defineField({
      name: 'workExplainedHeading',
      title: 'Work, explained heading',
      type: 'string',
      fieldset: 'sections',
    }),
    defineField({
      name: 'allProjectsLinkLabel',
      title: 'All projects link',
      type: 'string',
      fieldset: 'sections',
      description: 'Beside the Work, explained heading. Include the count if you want, e.g. All 14 projects.',
    }),
    richTextField(
      'bio',
      'Bio (legacy)',
      'No longer shown on the homepage. Use Headline and Intro instead.',
    ),
    defineField({
      name: 'featureLabel',
      title: 'Small label',
      type: 'string',
      fieldset: 'feature',
      description: 'Small capitals above the featured project name, e.g. Featured.',
    }),
    seo,
  ],
  preview: {prepare: () => ({title: 'Homepage'})},
})

export const projectsPageType = defineType({
  name: 'projectsPage',
  title: 'Work page',
  type: 'document',
  description: 'jakedcl.com/work and the shared text on every work item page. The work items themselves are under All work.',
  fieldsets: [
    {name: 'projectPage', title: 'Work item pages', description: 'Text used on every work item\'s own page (jakedcl.com/work/…).'},
    {
      name: 'traits',
      title: 'Traits & filters',
      description: 'Trait badges and the filter bar at the top of the Work list.',
    },
    {
      name: 'photoViewer',
      title: 'Screenshot viewer',
      description: 'The full-screen view that opens when someone clicks a screenshot on a project page.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    pageName('Work'),
    defineField({
      name: 'visitSiteLabel',
      title: 'Visit button label',
      type: 'string',
      fieldset: 'projectPage',
      description: 'The visible label on each work item page\'s Visit button (top right). Shown only when that item has a live site URL.',
    }),
    defineField({
      name: 'sourceLabel',
      title: 'GitHub button label',
      type: 'string',
      fieldset: 'projectPage',
      description: 'Accessible name for each work item page\'s GitHub icon button (top right). Shown only when that item has a GitHub source URL.',
    }),
    defineField({
      name: 'galleryAriaLabel',
      title: 'Screen-reader name for the screenshots',
      type: 'string',
      fieldset: 'projectPage',
      description: 'Not visible. What screen readers call the screenshots section, e.g. Screenshots.',
    }),
    defineField({
      name: 'openPhotoLabel',
      title: 'Screen-reader text on each screenshot',
      type: 'string',
      fieldset: 'photoViewer',
      description: 'Not visible. Read before a screenshot\'s description to say it opens larger, e.g. View larger.',
    }),
    defineField({name: 'previousPhotoLabel', title: 'Previous button', type: 'string', fieldset: 'photoViewer'}),
    defineField({name: 'nextPhotoLabel', title: 'Next button', type: 'string', fieldset: 'photoViewer'}),
    defineField({name: 'closePhotoLabel', title: 'Close button', type: 'string', fieldset: 'photoViewer'}),
    defineField({
      name: 'projectCountLabel',
      title: 'Project count line',
      type: 'string',
      fieldset: 'projectPage',
      description: 'Shown under Work in the project list, e.g. 14 projects. Include a number so the count updates when filters are applied.',
    }),
    defineField({
      name: 'traitFilterAllLabel',
      title: 'Filter: All',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'All',
    }),
    defineField({
      name: 'traitFilterBusinessLabel',
      title: 'Filter: Business',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Business',
    }),
    defineField({
      name: 'traitFilterMapsLabel',
      title: 'Filter: Maps',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Maps',
    }),
    defineField({
      name: 'traitFilterCreativeLabel',
      title: 'Filter: Creative',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Creative',
    }),
    defineField({
      name: 'traitFilterClientWorkLabel',
      title: 'Filter: Client work toggle',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Client work',
    }),
    defineField({
      name: 'traitClientBadgeLabel',
      title: 'Client badge',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Client',
    }),
    defineField({
      name: 'traitFilterAriaLabel',
      title: 'Filter bar (screen reader)',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'Filter work by trait',
      description: 'Not visible. What screen readers call the trait filter bar.',
    }),
    defineField({
      name: 'traitFilterEmptyMessage',
      title: 'Empty filter message',
      type: 'string',
      fieldset: 'traits',
      initialValue: 'No work matches these filters.',
      description: 'Shown when the active filters hide every project.',
    }),
    defineField({
      name: 'builtWithHeading',
      title: 'Built-with heading',
      type: 'string',
      fieldset: 'projectPage',
    }),
    defineField({
      name: 'howItWorksHeading',
      title: 'How-it-works heading',
      type: 'string',
      fieldset: 'projectPage',
    }),
    defineField({
      name: 'detailsLinkLabel',
      title: 'Details link',
      type: 'string',
      fieldset: 'projectPage',
      description: 'Link text on homepage project teasers and work list.',
    }),
    seo,
  ],
  preview: {prepare: () => ({title: 'Work page'})},
})

export const experiencePageType = defineType({
  name: 'experiencePage',
  title: 'Experience',
  type: 'document',
  description: 'Everything on jakedcl.com/experience.',
  fields: [
    pageName('Experience'),
    defineField({
      name: 'roles',
      title: 'Jobs',
      type: 'array',
      description: 'Newest first. Drag to reorder.',
      of: [defineArrayMember({type: 'experienceRole'})],
    }),
    defineField({
      name: 'seeMoreLabel',
      title: 'See More button',
      type: 'string',
      description: 'Text on the centered button under your shown jobs that opens the jobs marked "Hide behind See More". Leave empty to show every job with no button.',
    }),
    defineField({
      name: 'seeLessLabel',
      title: 'See Less button',
      type: 'string',
      description: 'Text on the same button once the jobs are open, to fold them away again. Leave empty to keep them open with no button.',
    }),
    defineField({
      name: 'educationHeading',
      title: 'Education heading',
      type: 'string',
      description: 'Heading above your schools and degrees.',
    }),
    defineField({
      name: 'education',
      title: 'Education',
      type: 'array',
      description: 'Shown below your jobs, above certifications. Leave empty to hide that block.',
      of: [defineArrayMember({type: 'educationEntry'})],
    }),
    defineField({
      name: 'certificationsHeading',
      title: 'Certifications heading',
      type: 'string',
      description: 'Heading above the certifications at the bottom of the page, below Education.',
    }),
    defineField({
      name: 'certifications',
      title: 'Certifications',
      type: 'array',
      description: 'Shown at the bottom of the page. Leave empty to hide that block.',
      of: [defineArrayMember({type: 'certification'})],
    }),
    seo,
  ],
  preview: {prepare: () => ({title: 'Experience'})},
})

export const skillsPageType = defineType({
  name: 'skillsPage',
  title: 'Stack icons',
  type: 'document',
  description:
    'Equal-weight Stack icon grid on /about#stack (formerly /stack). /stack redirects here. Drag to set order.',
  fieldsets: [
    {name: 'workflow', title: 'How I work with AI tools', options: {collapsible: true, collapsed: false}},
    {
      name: 'legacyPage',
      title: 'Legacy Stack page fields',
      description: 'No longer shown on the site. Kept for old data only.',
      options: {collapsible: true, collapsed: true},
    },
    {
      name: 'legacy',
      title: 'Legacy skill groups',
      description: 'No longer shown on the site. Migrate items into Stack icons above.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    pageName('Stack'),
    defineField({
      name: 'stackItems',
      title: 'Stack icons',
      type: 'array',
      description:
        'One list — same size icon + name for every item on About. Legacy “Section” values are merged automatically until you consolidate order here.',
      of: [defineArrayMember({type: 'stackItem'})],
    }),
    defineField({
      name: 'summary',
      title: 'Summary (legacy)',
      type: 'text',
      rows: 2,
      fieldset: 'legacyPage',
      readOnly: true,
    }),
    defineField({
      name: 'mainStackHeading',
      title: 'Main stack heading (legacy)',
      type: 'string',
      fieldset: 'legacyPage',
      readOnly: true,
    }),
    defineField({
      name: 'aroundHeading',
      title: 'Around it heading (legacy)',
      type: 'string',
      fieldset: 'legacyPage',
      readOnly: true,
    }),
    defineField({
      name: 'aiToolsHeading',
      title: 'AI coding tools heading (legacy)',
      type: 'string',
      fieldset: 'legacyPage',
      readOnly: true,
    }),
    defineField({
      name: 'workflowHeading',
      title: 'Heading',
      type: 'string',
      fieldset: 'workflow',
    }),
    defineField({
      name: 'workflowSteps',
      title: 'Steps',
      type: 'array',
      fieldset: 'workflow',
      of: [defineArrayMember({type: 'workflowStep'})],
    }),
    defineField({
      name: 'workflowSourceNote',
      title: 'Source note',
      type: 'text',
      rows: 2,
      fieldset: 'workflow',
      description: 'Optional small line under the workflow diagram.',
    }),
    defineField({
      name: 'groups',
      title: 'Skill groups',
      type: 'array',
      fieldset: 'legacy',
      of: [defineArrayMember({type: 'skillGroup'})],
    }),
    seo,
  ],
  preview: {prepare: () => ({title: 'Stack icons'})},
})

export const aboutPageType = defineType({
  name: 'aboutPage',
  title: 'About',
  type: 'document',
  description: 'Everything on jakedcl.com/about. Jobs and schools come from the Experience document.',
  fieldsets: [
    {name: 'resume', title: 'Experience on About', description: 'Headings for content from Experience (Jobs, Education, Certifications).'},
    {name: 'photos', title: 'Photo column'},
    {
      name: 'legacyStrip',
      title: 'Legacy stack strip',
      description: 'Replaced by the Stack icons document (nested under About in Studio).',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    pageName('About'),
    richTextField('body', 'About you', 'Bio paragraphs beside the photo column.'),
    defineField({
      name: 'experienceHeading',
      title: 'Experience heading',
      type: 'string',
      fieldset: 'resume',
    }),
    defineField({
      name: 'educationHeading',
      title: 'Education heading',
      type: 'string',
      fieldset: 'resume',
      description: 'Leave empty to use the heading from Experience.',
    }),
    defineField({
      name: 'certificationsHeading',
      title: 'Education and certification heading',
      type: 'string',
      fieldset: 'resume',
      description: 'Leave empty to use the certifications heading from Experience.',
    }),
    defineField({
      name: 'stackStripHeading',
      title: 'Stack strip heading (legacy)',
      type: 'string',
      fieldset: 'legacyStrip',
      readOnly: true,
    }),
    defineField({
      name: 'stackStripLinkLabel',
      title: 'Stack strip link (legacy)',
      type: 'string',
      fieldset: 'legacyStrip',
      readOnly: true,
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      type: 'array',
      fieldset: 'photos',
      description: 'Shown in the right column. Drag to reorder.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({name: 'alt', title: 'Image description (alt text)', type: 'string'}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'photoColumnLinkLabel',
      title: 'Link below photos',
      type: 'string',
      fieldset: 'photos',
      description: 'Small link under the photo grid. Shown only when the address below is also set.',
    }),
    defineField({
      name: 'photoColumnLinkHref',
      title: 'Link address',
      type: 'string',
      fieldset: 'photos',
      description: 'Where the link goes, e.g. /photos or a full web address.',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as {photoColumnLinkLabel?: string} | undefined
          const href = (value as string | undefined)?.trim()
          const label = parent?.photoColumnLinkLabel?.trim()
          if (!label && !href) return true
          if (!href) return 'Add the address, or clear the link text.'
          if (href.startsWith('/') || /^https?:\/\//.test(href)) return true
          return 'Start with / for a page on this site, or https:// for another site.'
        }),
    }),
    seo,
  ],
  preview: {prepare: () => ({title: 'About'})},
})

export const photosPageType = defineType({
  name: 'photosPage',
  title: 'Photos',
  type: 'document',
  description: 'Everything on jakedcl.com/photos.',
  fieldsets: [
    {
      name: 'photoViewer',
      title: 'Photo viewer',
      description: 'The full-screen view that opens when someone clicks a photo.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    pageName('Photos'),
    defineField({
      name: 'showInMenu',
      title: 'Show in menu (legacy)',
      type: 'boolean',
      initialValue: false,
      hidden: true,
      description: 'Photos is always in the main menu now. This field is ignored on the site.',
    }),
    defineField({
      name: 'intro',
      title: 'Intro',
      type: 'text',
      rows: 3,
      description: 'Optional short line above the gallery.',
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
    defineField({
      name: 'galleryAriaLabel',
      title: 'Screen-reader name for the gallery',
      type: 'string',
      fieldset: 'photoViewer',
      description: 'Not visible. What screen readers call the photo grid, e.g. Photo gallery.',
    }),
    defineField({
      name: 'openPhotoLabel',
      title: 'Screen-reader text on each photo',
      type: 'string',
      fieldset: 'photoViewer',
      description: 'Not visible. Read before a photo\'s description to say it opens larger, e.g. View larger.',
    }),
    defineField({name: 'previousPhotoLabel', title: 'Previous button', type: 'string', fieldset: 'photoViewer'}),
    defineField({name: 'nextPhotoLabel', title: 'Next button', type: 'string', fieldset: 'photoViewer'}),
    defineField({name: 'closePhotoLabel', title: 'Close button', type: 'string', fieldset: 'photoViewer'}),
    seo,
  ],
  preview: {prepare: () => ({title: 'Photos'})},
})

export const caseStudyPageType = defineType({
  name: 'caseStudyPage',
  title: 'Case study (archive)',
  type: 'document',
  readOnly: true,
  __experimental_omnisearch_visibility: false,
  description: 'Archive of the old /showcase page. Its content moved into the Logiparty project page; nothing on the site reads this anymore.',
  fieldsets: [
    {name: 'gallery', title: 'Screenshots'},
    {name: 'facts', title: 'Facts'},
    {name: 'steps', title: 'Workflow steps'},
    {name: 'stack', title: 'How it’s built'},
    {name: 'process', title: 'How it shipped'},
    {name: 'links', title: 'Links at the bottom'},
  ],
  fields: [
    defineField({
      name: 'project',
      title: 'Work item',
      type: 'reference',
      to: [{type: 'project'}],
      description: 'Which work item this case study is about. Its name is the page heading and the name in the homepage feature. Leave empty to hide /showcase and the homepage feature.',
      validation: (rule) => rule.required().warning('Empty hides /showcase and the homepage feature.'),
    }),
    defineField({name: 'eyebrow', title: 'Small line above the name', type: 'string'}),
    defineField({name: 'intro', title: 'Intro paragraph', type: 'text', rows: 5}),
    defineField({
      name: 'screenshots',
      title: 'Screenshots',
      type: 'array',
      fieldset: 'gallery',
      description: 'Product stills, shown one at a time with Previous and Next buttons.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({
              name: 'alt',
              title: 'Image description (alt text)',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({name: 'caption', title: 'Caption', type: 'string'}),
          ],
        }),
      ],
    }),
    defineField({name: 'previousLabel', title: 'Previous button', type: 'string', fieldset: 'gallery'}),
    defineField({name: 'nextLabel', title: 'Next button', type: 'string', fieldset: 'gallery'}),
    defineField({
      name: 'galleryAriaLabel',
      title: 'Screen-reader name for the screenshots',
      type: 'string',
      fieldset: 'gallery',
    }),
    defineField({name: 'factsHeading', title: 'Heading', type: 'string', fieldset: 'facts'}),
    defineField({
      name: 'facts',
      title: 'Facts',
      type: 'array',
      fieldset: 'facts',
      description: 'Each one shows a label and a short line; clicking shows the detail.',
      of: [defineArrayMember({type: 'caseStudyFact'})],
    }),
    defineField({name: 'factsAriaLabel', title: 'Screen-reader name for the facts', type: 'string', fieldset: 'facts'}),
    defineField({name: 'stepsHeading', title: 'Heading', type: 'string', fieldset: 'steps'}),
    defineField({
      name: 'steps',
      title: 'Steps',
      type: 'array',
      fieldset: 'steps',
      description: 'Shown as numbered tabs.',
      of: [defineArrayMember({type: 'caseStudyStep'})],
    }),
    defineField({name: 'stepsAriaLabel', title: 'Screen-reader name for the steps', type: 'string', fieldset: 'steps'}),
    defineField({name: 'stackHeading', title: 'Heading', type: 'string', fieldset: 'stack'}),
    defineField({name: 'stackNote', title: 'Text', type: 'text', rows: 3, fieldset: 'stack'}),
    defineField({name: 'processHeading', title: 'Heading', type: 'string', fieldset: 'process'}),
    defineField({name: 'processNote', title: 'Text', type: 'text', rows: 3, fieldset: 'process'}),
    defineField({name: 'productLink', title: 'Product link', type: 'labeledLink', fieldset: 'links'}),
    defineField({name: 'repoLink', title: 'Code link', type: 'labeledLink', fieldset: 'links'}),
    seo,
  ],
  preview: {
    select: {name: 'project.name'},
    prepare: ({name}) => ({title: 'Case study', subtitle: name}),
  },
})

export const seoSettingsType = defineType({
  name: 'seoSettings',
  title: 'Search & sharing',
  type: 'document',
  description: 'Site-wide settings for Google, link previews, the browser icon, and saving the site to a phone. Each page’s own title and description are on that page.',
  fieldsets: [
    {name: 'google', title: 'Google'},
    {name: 'preview', title: 'Link previews', description: 'The picture and name used when any page is shared.'},
    {name: 'card', title: 'Generated preview card', description: 'Used when no preview image is uploaded. The big words come from Big title on Site-wide.'},
    {name: 'icons', title: 'Icons and phone home screen'},
  ],
  fields: [
    defineField({
      name: 'siteUrl',
      title: 'Site address',
      type: 'url',
      description: 'The main address of the site, e.g. https://jakedcl.com. Used in Google results and shared links.',
      validation: (rule) => rule.required().uri({scheme: ['https']}),
    }),
    defineField({
      name: 'allowIndexing',
      title: 'Let Google and other search engines list the site',
      type: 'boolean',
      fieldset: 'google',
      initialValue: true,
    }),
    defineField({
      name: 'hiddenPaths',
      title: 'Addresses search engines should skip',
      type: 'array',
      of: [{type: 'string'}],
      fieldset: 'google',
      description: 'For example /studio.',
      validation: (rule) =>
        rule.custom((value) =>
          (value as string[] | undefined)?.every((p) => p.startsWith('/')) ?? true
            ? true
            : 'Each address starts with /.',
        ),
    }),
    defineField({
      name: 'personSummary',
      title: 'Profile summary for Google',
      type: 'text',
      rows: 3,
      fieldset: 'google',
      description: 'A one-line description of you that Google reads (not shown on the page).',
    }),
    defineField({
      name: 'keywords',
      title: 'Search keywords',
      type: 'array',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      fieldset: 'google',
    }),
    defineField({name: 'author', title: 'Author', type: 'string', fieldset: 'google'}),
    defineField({
      name: 'category',
      title: 'Site category',
      type: 'string',
      fieldset: 'google',
      description: 'One word for what the site is about, e.g. technology.',
    }),
    defineField({
      name: 'siteName',
      title: 'Site name',
      type: 'string',
      fieldset: 'preview',
      description: 'Shown above a shared link in some apps.',
    }),
    defineField({
      name: 'shareImage',
      title: 'Preview image (optional)',
      type: 'image',
      fieldset: 'preview',
      description: 'Upload a 1200 × 630 image to use it on every shared link. Leave empty to use the generated card below.',
    }),
    defineField({
      name: 'shareImageAlt',
      title: 'Preview image description',
      type: 'string',
      fieldset: 'preview',
      description: 'Describes the preview picture (uploaded or generated) for screen readers.',
    }),
    defineField({name: 'cardTopLine', title: 'Top line', type: 'string', fieldset: 'card', description: 'Small grey capitals at the top.'}),
    defineField({name: 'cardGreenWord', title: 'Green word', type: 'string', fieldset: 'card', description: 'Green word at the end of the top line, e.g. AVAILABLE.'}),
    defineField({name: 'cardBottomLine', title: 'Bottom line', type: 'string', fieldset: 'card'}),
    defineField({
      name: 'favicon',
      title: 'Browser tab icon (favicon)',
      type: 'image',
      fieldset: 'icons',
      // Hidden, data kept: the site now draws its icons from the globe config in code.
      hidden: true,
      description: 'No longer used. The browser tab and phone icons are drawn from the globe.',
    }),
    defineField({name: 'appName', title: 'App name', type: 'string', fieldset: 'icons', description: 'Full name when the site is installed as an app.'}),
    defineField({
      name: 'appShortName',
      title: 'App short name',
      type: 'string',
      fieldset: 'icons',
      description: 'The name under the home-screen icon.',
      validation: (rule) => rule.max(12).warning('Phones cut this off after about 12 characters.'),
    }),
    defineField({name: 'appDescription', title: 'App description', type: 'string', fieldset: 'icons'}),
  ],
  preview: {prepare: () => ({title: 'Search & sharing'})},
})
