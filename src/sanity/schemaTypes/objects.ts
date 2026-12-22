import {defineArrayMember, defineField, defineType} from 'sanity'

import {projectDemoType} from './projectDemo'

/** Rich text used for bios: paragraphs with bold, italic, and links. */
export function richTextField(name: string, title: string, description: string) {
  return defineField({
    name,
    title,
    type: 'array',
    description,
    of: [
      defineArrayMember({
        type: 'block',
        styles: [{title: 'Normal', value: 'normal'}],
        lists: [],
        marks: {
          decorators: [
            {title: 'Bold', value: 'strong'},
            {title: 'Italic', value: 'em'},
          ],
          annotations: [
            defineArrayMember({
              name: 'link',
              type: 'object',
              title: 'Link',
              fields: [
                defineField({
                  name: 'href',
                  title: 'URL',
                  type: 'url',
                  validation: (rule) =>
                    rule.uri({scheme: ['http', 'https', 'mailto', 'tel']}),
                }),
              ],
            }),
          ],
        },
      }),
    ],
  })
}

/** Longer rich text for project pages: paragraphs, a sub-heading style, lists, bold, italic, and links. */
export function detailedRichTextField(name: string, title: string, description: string) {
  return defineField({
    name,
    title,
    type: 'array',
    description,
    of: [
      defineArrayMember({
        type: 'block',
        styles: [
          {title: 'Normal', value: 'normal'},
          {title: 'Heading', value: 'h3'},
        ],
        lists: [
          {title: 'Bullets', value: 'bullet'},
          {title: 'Numbered', value: 'number'},
        ],
        marks: {
          decorators: [
            {title: 'Bold', value: 'strong'},
            {title: 'Italic', value: 'em'},
          ],
          annotations: [
            defineArrayMember({
              name: 'link',
              type: 'object',
              title: 'Link',
              fields: [
                defineField({
                  name: 'href',
                  title: 'URL',
                  type: 'url',
                  validation: (rule) => rule.uri({scheme: ['http', 'https', 'mailto', 'tel']}),
                }),
              ],
            }),
          ],
        },
      }),
    ],
  })
}

/** An image with required alt text. */
export function imageWithAltField(
  name: string,
  title: string,
  description: string,
  extraFields: ReturnType<typeof defineField>[] = [],
) {
  return defineField({
    name,
    title,
    type: 'image',
    description,
    options: {hotspot: true},
    fields: [
      defineField({
        name: 'alt',
        title: 'Image description (alt text)',
        type: 'string',
        description: 'What the image shows, for screen readers and if the image fails to load.',
        validation: (rule) =>
          rule.custom((value, context) => {
            const parent = context.parent as {asset?: unknown} | undefined
            if (parent?.asset && !value?.trim()) return 'Describe the image.'
            return true
          }),
      }),
      ...extraFields,
    ],
  })
}

export const pageSeoType = defineType({
  name: 'pageSeo',
  title: 'Search & sharing for this page',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'title',
      title: 'Browser tab and Google title',
      type: 'string',
      description: 'The title in the browser tab and the blue link on Google.',
      validation: (rule) => rule.required().warning(),
    }),
    defineField({
      name: 'description',
      title: 'Google description',
      type: 'text',
      rows: 3,
      description: 'The short blurb under the title on Google. Keep it under 160 characters.',
      validation: (rule) => rule.max(160).warning('Google cuts this off after about 160 characters.'),
    }),
    defineField({
      name: 'shareTitle',
      title: 'Link preview title',
      type: 'string',
      description: 'The bold title when this page is shared in iMessage, Slack, LinkedIn, X, and so on.',
    }),
    defineField({
      name: 'shareDescription',
      title: 'Link preview description',
      type: 'text',
      rows: 2,
      description: 'The line under the title in a shared link preview.',
    }),
  ],
})

/** Optional replacement for the text Google and shared links get automatically. */
export const searchTextType = defineType({
  name: 'searchText',
  title: 'Google and sharing text',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(160).warning('Google cuts this off after about 160 characters.'),
    }),
  ],
})

export const siteLinkType = defineType({
  name: 'siteLink',
  title: 'Link',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Text', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'href',
      title: 'Address',
      type: 'url',
      description: 'A web address, mailto:you@example.com, or tel:+15555555555.',
      validation: (rule) => rule.required().uri({scheme: ['http', 'https', 'mailto', 'tel']}),
    }),
  ],
  preview: {select: {title: 'label', subtitle: 'href'}},
})

export const labeledLinkType = defineType({
  name: 'labeledLink',
  title: 'Link',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Link text', type: 'string'}),
    defineField({
      name: 'url',
      title: 'Address',
      type: 'url',
      validation: (rule) =>
        rule.uri({scheme: ['http', 'https']}).custom((value, context) => {
          const parent = context.parent as {label?: string} | undefined
          if (parent?.label?.trim() && !value) return 'Add the address for this link, or clear the link text.'
          if (value && !parent?.label?.trim()) return 'Add the link text, or clear the address.'
          return true
        }),
    }),
  ],
})

const bullets = defineField({
  name: 'bullets',
  title: 'Bullet points',
  type: 'array',
  of: [{type: 'string'}],
})

export const experienceRoleType = defineType({
  name: 'experienceRole',
  title: 'Job',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Job title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'organization', title: 'Company', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'organizationUrl',
      title: 'Company website',
      type: 'url',
      description: 'Optional. Makes the company name a link.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({name: 'period', title: 'Dates', type: 'string', description: 'For example 10/2024–09/2025 or 2025–Present.'}),
    bullets,
    defineField({
      name: 'hideBehindSeeMore',
      title: 'Hide behind See More',
      type: 'boolean',
      // About lists every job; nothing reads this anymore.
      hidden: true,
      description: 'On: this job is folded away until a visitor clicks the See More button on /experience. Off: always shown.',
      initialValue: false,
    }),
  ],
  preview: {
    select: {title: 'title', organization: 'organization', period: 'period'},
    prepare: ({title, organization, period}) => ({
      title,
      subtitle: [organization, period].filter(Boolean).join(' · '),
    }),
  },
})

export const educationEntryType = defineType({
  name: 'educationEntry',
  title: 'School',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Degree', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'organization', title: 'School', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'organizationUrl',
      title: 'School website',
      type: 'url',
      description: 'Optional. Makes the school name a link.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({name: 'period', title: 'Dates', type: 'string'}),
    bullets,
  ],
  preview: {
    select: {title: 'title', organization: 'organization', period: 'period'},
    prepare: ({title, organization, period}) => ({
      title,
      subtitle: [organization, period].filter(Boolean).join(' · '),
    }),
  },
})

export const certificationType = defineType({
  name: 'certification',
  title: 'Certification',
  type: 'object',
  fields: [
    defineField({name: 'name', title: 'Certification name', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'issuer', title: 'Issuer', type: 'string', description: 'Optional. Who issued it, e.g. Google.'}),
    defineField({name: 'date', title: 'Date', type: 'string', description: 'Optional. For example 05/2025.'}),
    defineField({
      name: 'credentialLinkText',
      title: 'Credential link text',
      type: 'string',
      description: 'For example View credential.',
    }),
    defineField({
      name: 'credentialUrl',
      title: 'Credential link',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
  ],
  preview: {select: {title: 'name', subtitle: 'issuer'}},
})

const signalAccentOptions = {list: [
  {title: 'Yellow', value: 'yellow'},
  {title: 'Blue', value: 'blue'},
  {title: 'Red', value: 'red'},
  {title: 'Green', value: 'green'},
]}

export const stackItemType = defineType({
  name: 'stackItem',
  title: 'Stack item',
  type: 'object',
  fields: [
    defineField({name: 'name', title: 'Name', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'iconSlug',
      title: 'Icon file name',
      type: 'string',
      description:
        'Matches a file in the site’s stack-icons folder (no .svg), e.g. typescript, nextdotjs, postgresql.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'roleLabel',
      title: 'Short label (legacy)',
      type: 'string',
      hidden: true,
      description: 'No longer shown. Kept so existing documents keep their data.',
    }),
    defineField({
      name: 'section',
      title: 'Section (legacy)',
      type: 'string',
      hidden: true,
      options: {
        list: [
          {title: 'Main stack', value: 'main'},
          {title: 'Around it', value: 'around'},
          {title: 'AI coding tools', value: 'ai'},
        ],
        layout: 'radio',
      },
      description: 'Hidden on the site. Legacy items still merge main → around → AI until order is set in one list.',
    }),
  ],
  preview: {
    select: {title: 'name'},
  },
})

export const howItWorksStepType = defineType({
  name: 'howItWorksStep',
  title: 'How-it-works step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Step title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'body', title: 'Step text', type: 'text', rows: 3}),
    defineField({
      name: 'iconSlug',
      title: 'Icon file name',
      type: 'string',
      description: 'Optional stack-icons file (no .svg) shown beside the title.',
    }),
    defineField({
      name: 'accent',
      title: 'Top border color',
      type: 'string',
      options: signalAccentOptions,
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {select: {title: 'title', subtitle: 'accent'}},
})

export const workflowStepType = defineType({
  name: 'workflowStep',
  title: 'Workflow step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Step title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'body', title: 'Step text', type: 'text', rows: 3}),
    defineField({
      name: 'accent',
      title: 'Top border color',
      type: 'string',
      options: signalAccentOptions,
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {select: {title: 'title'}},
})

export const skillGroupType = defineType({
  name: 'skillGroup',
  title: 'Skill group',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Group name', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'items',
      title: 'Skills',
      type: 'array',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      description: 'Type a skill and press Enter. They show in this order, separated by commas.',
      validation: (rule) => rule.min(1),
    }),
  ],
  preview: {
    select: {title: 'label', items: 'items'},
    prepare: ({title, items}) => ({
      title,
      subtitle: Array.isArray(items) ? `${items.length} skills` : undefined,
    }),
  },
})

export const caseStudyFactType = defineType({
  name: 'caseStudyFact',
  title: 'Fact',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'teaser', title: 'Short line', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'detail', title: 'More detail (shows when clicked)', type: 'text', rows: 3}),
  ],
  preview: {select: {title: 'label', subtitle: 'teaser'}},
})

export const caseStudyStepType = defineType({
  name: 'caseStudyStep',
  title: 'Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Step name', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'body', title: 'What happens', type: 'text', rows: 3, validation: (rule) => rule.required()}),
  ],
  preview: {select: {title: 'title', subtitle: 'body'}},
})

export const contactFormType = defineType({
  name: 'contactForm',
  title: 'Contact form copy',
  type: 'object',
  fields: [
    defineField({
      name: 'modalTitle',
      title: 'Modal title',
      type: 'string',
      initialValue: 'Contact',
    }),
    defineField({
      name: 'nameLabel',
      title: 'Name field label',
      type: 'string',
      initialValue: 'Name',
    }),
    defineField({
      name: 'emailLabel',
      title: 'Email field label',
      type: 'string',
      initialValue: 'Email',
    }),
    defineField({
      name: 'messageLabel',
      title: 'Message field label',
      type: 'string',
      initialValue: 'Message',
    }),
    defineField({
      name: 'sendLabel',
      title: 'Send button',
      type: 'string',
      initialValue: 'Send',
    }),
    defineField({
      name: 'successMessage',
      title: 'Success message',
      type: 'string',
      initialValue: 'Thanks — your message was sent.',
    }),
    defineField({
      name: 'errorMessage',
      title: 'Error message',
      type: 'string',
      initialValue: 'Something went wrong. Try again in a moment.',
    }),
    defineField({
      name: 'closeLabel',
      title: 'Close button (screen readers)',
      type: 'string',
      initialValue: 'Close',
    }),
  ],
})

export const objectTypes = [
  pageSeoType,
  searchTextType,
  siteLinkType,
  labeledLinkType,
  experienceRoleType,
  educationEntryType,
  certificationType,
  stackItemType,
  howItWorksStepType,
  workflowStepType,
  skillGroupType,
  caseStudyFactType,
  caseStudyStepType,
  contactFormType,
  projectDemoType,
]
