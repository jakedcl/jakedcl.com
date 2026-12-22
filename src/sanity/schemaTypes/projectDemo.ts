import {PlayIcon} from '@sanity/icons/Play'
import {defineField, defineType} from 'sanity'

const demoKindOptions = [
  {title: 'Video clip', value: 'clip'},
  {title: 'Embedded page (iframe)', value: 'iframe'},
  {title: 'Live widget', value: 'liveWidget'},
]

const demoWidgetOptions = [{title: 'Staten Transit arrivals', value: 'statenArrivals'}]

function kindIs(parent: {kind?: string} | undefined, kind: string): boolean {
  return parent?.kind === kind
}

export const projectDemoType = defineType({
  name: 'projectDemo',
  title: 'Live demo',
  type: 'object',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'enabled',
      title: 'Show a demo on the project page',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'kind',
      title: 'Demo type',
      type: 'string',
      options: {list: demoKindOptions, layout: 'radio'},
      hidden: ({parent}) => parent?.enabled !== true,
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as {enabled?: boolean} | undefined
          if (parent?.enabled === true && !value) return 'Choose a demo type'
          return true
        }),
    }),
    defineField({
      name: 'heading',
      title: 'Section heading',
      type: 'string',
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    defineField({
      name: 'body',
      title: 'Intro text',
      type: 'text',
      rows: 3,
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    defineField({
      name: 'ctaLabel',
      title: 'Button text',
      type: 'string',
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    defineField({
      name: 'ctaUrl',
      title: 'Button link',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    defineField({
      name: 'clip',
      title: 'Video clip',
      type: 'file',
      options: {
        accept: 'video/mp4,video/webm',
      },
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'clip'),
    }),
    defineField({
      name: 'poster',
      title: 'Video poster',
      type: 'image',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Image description (alt text)',
        }),
      ],
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'clip'),
    }),
    defineField({
      name: 'embedUrl',
      title: 'Embed URL',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'iframe'),
    }),
    defineField({
      name: 'embedHeight',
      title: 'Embed height (px)',
      type: 'number',
      validation: (rule) => rule.min(200).max(1200),
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'iframe'),
    }),
    defineField({
      name: 'embedTitle',
      title: 'Embed title (accessible name)',
      type: 'string',
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'iframe'),
    }),
    defineField({
      name: 'widget',
      title: 'Widget',
      type: 'string',
      options: {list: demoWidgetOptions, layout: 'radio'},
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'liveWidget'),
    }),
    defineField({
      name: 'dataUrl',
      title: 'Widget API base URL',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'liveWidget'),
    }),
    defineField({
      name: 'stopId',
      title: 'Stop ID',
      type: 'string',
      hidden: ({parent}) => parent?.enabled !== true || !kindIs(parent, 'liveWidget'),
    }),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    defineField({
      name: 'fallbackImage',
      title: 'Fallback image',
      type: 'image',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Image description (alt text)',
        }),
      ],
      description: 'Shown when the demo cannot load.',
      hidden: ({parent}) => parent?.enabled !== true,
    }),
    // Now fixed text in src/lib/projectDemo.ts. Hidden, so the old text is kept.
    ...['embedInteractLabel', 'loadingLabel', 'errorLabel', 'emptyLabel'].map((name) =>
      defineField({name, type: 'string', hidden: true, readOnly: true}),
    ),
  ],
})