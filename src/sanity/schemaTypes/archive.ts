import {defineArrayMember, defineField, defineType} from 'sanity'

import {richTextField} from './objects'

/*
 * Documents the site no longer needs. Their text moved to My info, Settings, or
 * src/lib/labels.ts. Kept read-only and out of the Studio menu so nothing is lost.
 */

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

export const projectsPageType = defineType({
  name: 'projectsPage',
  title: 'Old Work page (archive)',
  type: 'document',
  readOnly: true,
  __experimental_omnisearch_visibility: false,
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
  title: 'Old Experience (archive)',
  type: 'document',
  readOnly: true,
  __experimental_omnisearch_visibility: false,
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

export const aboutPageType = defineType({
  name: 'aboutPage',
  title: 'Old About (archive)',
  type: 'document',
  readOnly: true,
  __experimental_omnisearch_visibility: false,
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
