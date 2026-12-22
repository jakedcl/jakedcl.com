import {CogIcon} from '@sanity/icons/Cog'
import {ProjectsIcon} from '@sanity/icons/Projects'
import {orderableDocumentListDeskItem} from '@sanity/orderable-document-list'
import type {StructureResolver} from 'sanity/structure'

/** Studio sidebar: one item per thing Jake edits. Archived documents are left out. */
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('jakedcl.com')
    .items([
      S.listItem().singleton('myInfo'),
      S.listItem().singleton('homePage'),
      orderableDocumentListDeskItem({
        type: 'project',
        id: 'projects',
        title: 'Work',
        icon: ProjectsIcon,
        S,
        context,
      }),
      S.listItem().singleton('skillsPage'),
      S.listItem().singleton('photosPage'),
      S.divider(),
      S.listItem()
        .title('Settings')
        .id('settings')
        .icon(CogIcon)
        .child(
          S.list()
            .title('Settings')
            .items([
              S.listItem().singleton('siteGlobals'),
              S.listItem().singleton('seoSettings'),
              S.listItem().singleton('redirects'),
            ]),
        ),
    ])
