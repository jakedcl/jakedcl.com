import {orderRankField, orderRankOrdering} from '@sanity/orderable-document-list'
import {defineArrayMember, defineField, defineType} from 'sanity'

import TechStackInput from '@/sanity/components/TechStackInput'

import {detailedRichTextField} from './objects'

export const projectType = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  orderings: [orderRankOrdering],
  groups: [
    {name: 'basics', title: 'Basics', default: true},
    {name: 'page', title: 'Project page'},
    {name: 'extras', title: 'Extras'},
  ],
  fields: [
    defineField({
      name: 'name',
      group: 'basics',
      title: 'Name',
      type: 'string',
      description: 'The project name everywhere on the site.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      group: 'basics',
      title: 'Page address',
      type: 'slug',
      description: 'jakedcl.com/work/<this>. Click Generate to make it from the name. Changing it breaks old links.',
      options: {source: 'name', maxLength: 64},
      validation: (rule) => rule.required().error('The project needs a page address to get its own page.'),
    }),
    defineField({
      name: 'description',
      group: 'basics',
      title: 'Description',
      type: 'text',
      rows: 3,
      description:
        'One or two sentences. Used on the Work list, the project page, the homepage, Google, and shared links.',
    }),
    defineField({
      name: 'link',
      group: 'basics',
      title: 'Live site link',
      type: 'url',
      description: 'Adds the Visit button. Empty hides it.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'githubUrl',
      group: 'basics',
      title: 'GitHub source link',
      type: 'url',
      description: 'Adds the GitHub button. Empty hides it.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'trait',
      group: 'basics',
      title: 'Type',
      type: 'string',
      description: 'The tag on the project and its filter on the Work page.',
      options: {
        list: [
          {title: 'Business', value: 'business'},
          {title: 'Maps', value: 'maps'},
          {title: 'Creative', value: 'creative'},
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'isClientWork',
      group: 'basics',
      title: 'Client work',
      type: 'boolean',
      initialValue: false,
      description: 'Adds the Client badge.',
    }),
    defineField({
      name: 'traitNote',
      group: 'extras',
      title: 'Extra tag (optional)',
      type: 'string',
      description: 'A short word beside the type, e.g. Charity.',
      validation: (rule) => rule.max(32),
    }),
    defineField({
      name: 'featured',
      group: 'basics',
      title: 'Featured on homepage',
      type: 'boolean',
      initialValue: false,
      description: 'Shows this project on the homepage.',
    }),
    defineField({
      name: 'featuredPitch',
      group: 'basics',
      title: 'Shorter homepage version (optional)',
      type: 'text',
      rows: 2,
      description: 'A shorter version for the homepage. Leave empty to use the description.',
      hidden: ({document}) => document?.featured !== true,
    }),
    defineField({
      name: 'photos',
      group: 'basics',
      title: 'Screenshots',
      type: 'array',
      description: 'Drag to reorder. All show on the project page; the lists rotate through them.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({name: 'alt', type: 'string', title: 'Image description (alt text)', description: 'What the screenshot shows, read by screen readers on the project\'s page.'}),
            defineField({name: 'caption', type: 'string', title: 'Caption', description: 'Optional. Shown under the screenshot on the project\'s page.'}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'techStack',
      group: 'page',
      title: 'Built with',
      type: 'array',
      description: 'Pick from your Stack.',
      of: [{type: 'string'}],
      components: {input: TechStackInput},
    }),
    defineField({
      name: 'builtWith',
      group: 'page',
      title: 'Built with (legacy tags)',
      type: 'array',
      description:
        'Older free-text tags. Still used when Built with above is empty. Prefer the Stack list picker.',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      hidden: ({document}) => {
        const keys = document?.techStack
        return Array.isArray(keys) && keys.some((item) => typeof item === 'string' && item.trim())
      },
    }),
    defineField({
      name: 'howItWorks',
      group: 'page',
      title: 'How it works',
      type: 'array',
      description: 'Step-by-step diagram on the project page and homepage.',
      of: [defineArrayMember({type: 'howItWorksStep'})],
    }),
    {
      ...detailedRichTextField(
        'details',
        'Write-up',
        'The longer text on the project page. Use headings, lists, bold, italic, and links.',
      ),
      group: 'page',
    },
    defineField({
      name: 'demo',
      group: 'extras',
      title: 'Live demo',
      type: 'projectDemo',
      description:
        'Optional video, embedded page, or live widget on the project page.',
    }),
    defineField({
      name: 'search',
      group: 'extras',
      title: 'Different text for Google and sharing (optional)',
      type: 'searchText',
      options: {collapsible: true, collapsed: true},
      description: 'Filled in from the name and description when empty.',
    }),
    // Replaced by the automatic text and `search` above. Hidden, so the old text is kept.
    defineField({name: 'seo', type: 'pageSeo', hidden: true, readOnly: true}),
    orderRankField({type: 'project'}),
  ],
  preview: {
    select: {title: 'name', link: 'link', media: 'photos.0', featured: 'featured'},
    prepare: ({title, link, media, featured}) => {
      let subtitle: string | undefined
      try {
        subtitle = link ? new URL(link).host : undefined
      } catch {
        subtitle = link
      }
      return {
        title: title || 'Untitled project',
        subtitle: [subtitle, featured ? 'Featured' : ''].filter(Boolean).join(' · ') || undefined,
        media,
      }
    },
  },
})
