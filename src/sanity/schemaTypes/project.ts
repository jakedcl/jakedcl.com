import {orderRankField, orderRankOrdering} from '@sanity/orderable-document-list'
import {defineArrayMember, defineField, defineType} from 'sanity'

import TechStackInput from '@/sanity/components/TechStackInput'

import {detailedRichTextField} from './objects'

export const projectType = defineType({
  name: 'project',
  title: 'Work',
  type: 'document',
  orderings: [orderRankOrdering],
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      description: 'Shown in the Work list, as the heading on the work item\'s page, and on the homepage when featured.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Page address',
      type: 'slug',
      description: 'The end of this work item\'s page address: jakedcl.com/work/<this>. Click Generate to make it from the name. Changing it breaks old links to the page.',
      options: {source: 'name', maxLength: 64},
      validation: (rule) => rule.required().error('The project needs a page address to get its own page.'),
    }),
    defineField({
      name: 'description',
      title: 'Short description',
      type: 'text',
      rows: 3,
      description: 'Plain text. Shown next to the name in the Work list (up to about 4 lines there), at the top of the work item\'s page, and on the homepage when featured.',
    }),
    defineField({
      name: 'link',
      title: 'Live site link',
      type: 'url',
      description: 'The live site. Powers the Visit button at the top of the work item\'s page when filled in.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'githubUrl',
      title: 'GitHub source link',
      type: 'url',
      description: 'The project\'s public GitHub repository. Powers the GitHub button at the top of the work item\'s page when filled in.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'trait',
      title: 'Trait',
      type: 'string',
      description: 'Powers the trait pill and Work page filters (Business, Maps, or Creative).',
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
      title: 'Client work',
      type: 'boolean',
      initialValue: false,
      description: 'On: shows the Client badge and matches the Client work filter on /work.',
    }),
    defineField({
      name: 'traitNote',
      title: 'Trait note (optional)',
      type: 'string',
      description: 'Short extra label on the trait pill, e.g. Charity.',
      validation: (rule) => rule.max(32),
    }),
    defineField({
      name: 'featured',
      title: 'Featured on homepage',
      type: 'boolean',
      initialValue: false,
      description: 'On: this work item shows in the featured block on the homepage. Featured items take turns in a random order each visit, and two random screenshots show in each turn.',
    }),
    defineField({
      name: 'featuredPitch',
      title: 'Homepage pitch (optional)',
      type: 'text',
      rows: 2,
      description: 'A shorter line for the homepage feature. Leave empty to use the short description there.',
      hidden: ({document}) => document?.featured !== true,
    }),
    defineField({
      name: 'photos',
      title: 'Screenshots',
      type: 'array',
      description: 'Add as many as you like and drag to reorder. They take turns every 3 seconds in the Work list and on the homepage, and all show on the work item\'s page.',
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
      title: 'Built with',
      type: 'array',
      description: 'Technologies for this work item, chosen from the Stack list (names and icons stay aligned).',
      of: [{type: 'string'}],
      components: {input: TechStackInput},
    }),
    defineField({
      name: 'builtWith',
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
      title: 'How it works',
      type: 'array',
      description: 'Flow steps on the work page and on the homepage Work, explained block.',
      of: [defineArrayMember({type: 'howItWorksStep'})],
    }),
    detailedRichTextField(
      'details',
      'Work page write-up',
      'The longer write-up on the work item\'s own page, under the screenshots. Use headings, bullet or numbered lists, bold, italic, and links.',
    ),
    defineField({
      name: 'demo',
      title: 'Live demo',
      type: 'projectDemo',
      description:
        'Optional clip, embed, or live widget between the Visit/GitHub buttons and How it works on this work page.',
    }),
    defineField({
      name: 'seo',
      title: 'Search & sharing for this work page',
      type: 'pageSeo',
      description: 'Not shown on the page. What Google, browser tabs, and shared-link previews show for this work item\'s page.',
    }),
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
        title: title || 'Untitled work item',
        subtitle: [subtitle, featured ? 'Featured' : ''].filter(Boolean).join(' · ') || undefined,
        media,
      }
    },
  },
})
