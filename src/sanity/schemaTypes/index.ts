import {type SchemaTypeDefinition} from 'sanity'

import {legacySettingsType} from './legacySettings'
import {objectTypes} from './objects'
import {aboutPageType, caseStudyPageType, experiencePageType, projectsPageType} from './archive'
import {
  homePageType,
  myInfoType,
  photosPageType,
  seoSettingsType,
  siteGlobalsType,
  skillsPageType,
} from './pages'
import {projectType} from './project'
import {redirectRuleType, redirectsType} from './redirects'

export const schema: {types: SchemaTypeDefinition[]} = {
  types: [
    ...objectTypes,
    redirectRuleType,
    myInfoType,
    siteGlobalsType,
    homePageType,
    projectsPageType,
    experiencePageType,
    skillsPageType,
    aboutPageType,
    photosPageType,
    caseStudyPageType,
    seoSettingsType,
    redirectsType,
    projectType,
    legacySettingsType,
  ],
}
