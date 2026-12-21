import {ProjectsIcon} from '@sanity/icons/Projects'
import {UserIcon} from '@sanity/icons/User'
import {orderableDocumentListDeskItem} from '@sanity/orderable-document-list'
import type {StructureResolver} from 'sanity/structure'

/**
 * Studio sidebar: matches the live menu (Overview, Work, Photos, About).
 * Stack icons and Experience data are nested under About.
 */
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('jakedcl.com')
    .items([
      S.listItem().singleton('siteGlobals'),
      S.divider(),
      S.listItem().singleton('homePage'),
      S.listItem()
        .title('Work')
        .id('projects')
        .icon(ProjectsIcon)
        .child(
          S.list()
            .title('Work')
            .items([
              S.listItem().singleton('projectsPage'),
              orderableDocumentListDeskItem({
                type: 'project',
                id: 'all-projects',
                title: 'All work (drag to reorder)',
                icon: ProjectsIcon,
                S,
                context,
              }),
            ]),
        ),
      S.listItem().singleton('photosPage'),
      S.listItem()
        .title('About')
        .id('about')
        .icon(UserIcon)
        .child(
          S.list()
            .title('About')
            .items([
              S.listItem().singleton('aboutPage'),
              S.listItem().singleton('skillsPage').title('Stack icons'),
              S.listItem().singleton('experiencePage').title('Experience (resume data)'),
            ]),
        ),
      S.divider(),
      S.listItem().singleton('seoSettings'),
      S.listItem().singleton('redirects'),
    ])