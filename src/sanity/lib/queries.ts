import {defineQuery} from 'next-sanity'

const image = `{
  alt,
  caption,
  "url": asset->url,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height,
  "hotspot": hotspot{ x, y }
}`

const richText = `[]{
  _key,
  _type,
  style,
  children[]{ _key, _type, marks, text },
  markDefs[]{ _key, _type, href }
}`

const richTextWithLists = `[]{
  _key,
  _type,
  style,
  listItem,
  level,
  children[]{ _key, _type, marks, text },
  markDefs[]{ _key, _type, href }
}`

const photos = `"photos": photos[defined(asset)]${image}`

const seo = `seo{ title, description, shareTitle, shareDescription }`

const howItWorks = `howItWorks[]{ _key, title, body, iconSlug, accent }`

const projectDemo = `demo{
  enabled,
  kind,
  heading,
  body,
  ctaLabel,
  ctaUrl,
  "clipUrl": clip.asset->url,
  "clipMime": clip.asset->mimeType,
  poster{ alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height },
  embedUrl,
  embedHeight,
  embedTitle,
  embedInteractLabel,
  widget,
  dataUrl,
  stopId,
  caption,
  fallbackImage{ alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height },
  loadingLabel,
  errorLabel,
  emptyLabel
}`

const stackItems = `stackItems[]{ _key, name, iconSlug, roleLabel, section }`

const sidebarStack = `"sidebarStack": *[_id == "skillsPage"][0].stackItems[section == "main"]{ _key, name, iconSlug }`

/** Everything every page needs: site-wide text, menu, and search & sharing settings. */
export const siteQuery = defineQuery(`{
  "globals": *[_id == "siteGlobals"][0]{
    bigTitle, name, tagline, footerLinks[]{ _key, label, href }, newTabNote, navAriaLabel,
    overviewNavLabel, stackNavLabel, mainStackSidebarLabel, contactSidebarLabel, availabilityLine,
    menuOpenLabel, menuCloseLabel,
    notFoundTitle, notFoundBody, notFoundLinkLabel, notFoundHint
  },
  "nav": {
    "projects": *[_id == "projectsPage"][0].pageName,
    "stack": *[_id == "skillsPage"][0].pageName,
    "about": *[_id == "aboutPage"][0].pageName
  },
  ${sidebarStack},
  "photosNav": *[_id == "photosPage"][0]{
    "label": select(showInMenu == true => pageName, null)
  },
  "seo": *[_id == "seoSettings"][0]{
    siteUrl, allowIndexing, hiddenPaths, personSummary, keywords, author, category,
    siteName, "shareImage": shareImage${image}, shareImageAlt,
    cardTopLine, cardGreenWord, cardBottomLine,
    appName, appShortName, appDescription
  },
  "homeSeo": *[_id == "homePage"][0].${seo}
}`)

export const homeQuery = defineQuery(`*[_id == "homePage"][0]{
  headline, intro, bio${richText}, emailMeLabel, seeWorkLabel, githubLabel,
  contactForm{
    modalTitle, nameLabel, emailLabel, messageLabel,
    sendLabel, successMessage, errorMessage, closeLabel
  },
  mainStackHeading, stackPageLinkLabel, workExplainedHeading, allProjectsLinkLabel,
  "mainStack": *[_id == "skillsPage"][0].stackItems[section == "main"]{ _key, name, iconSlug },
  "featured": *[_type == "project" && featured == true && defined(slug.current)] | order(orderRank asc){
    _id,
    name,
    "slug": slug.current,
    description,
    featuredPitch,
    link,
    githubUrl,
    ${photos},
    ${howItWorks}
  }
}`)

const workFilterLabels = `traitFilterAllLabel,
    traitFilterBusinessLabel,
    traitFilterMapsLabel,
    traitFilterCreativeLabel,
    traitFilterClientWorkLabel,
    traitClientBadgeLabel,
    traitFilterAriaLabel,
    traitFilterEmptyMessage`

const projectTraits = `trait, isClientWork, traitNote`

export const projectsPageQuery = defineQuery(`{
  "page": *[_id == "projectsPage"][0]{
    pageName,
    visitSiteLabel,
    sourceLabel,
    projectCountLabel,
    builtWithHeading,
    howItWorksHeading,
    detailsLinkLabel,
    ${workFilterLabels},
    ${seo}
  },
  "projects": *[_type == "project"] | order(orderRank asc){
    _id,
    name,
    "slug": slug.current,
    description,
    link,
    githubUrl,
    ${projectTraits},
    ${photos}
  }
}`)

/** One work item's own page, plus the shared labels from the Work page. */
export const projectPageQuery = defineQuery(`{
  "page": *[_id == "projectsPage"][0]{
    pageName,
    visitSiteLabel,
    sourceLabel,
    galleryAriaLabel,
    openPhotoLabel,
    previousPhotoLabel,
    nextPhotoLabel,
    closePhotoLabel,
    projectCountLabel,
    builtWithHeading,
    howItWorksHeading,
    detailsLinkLabel,
    ${workFilterLabels}
  },
  "stackCatalog": *[_id == "skillsPage"][0].stackItems[]{ _key, name, iconSlug },
  "project": *[_type == "project" && slug.current == $slug][0]{
    _id,
    name,
    "slug": slug.current,
    description,
    link,
    githubUrl,
    ${projectTraits},
    techStack,
    builtWith,
    ${howItWorks},
    ${photos},
    details${richTextWithLists},
    ${projectDemo},
    ${seo}
  }
}`)

/** Page addresses of every project, in list order (static generation and the sitemap). */
export const projectSlugsQuery = defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderRank asc).slug.current`)

export const experiencePageQuery = defineQuery(`*[_id == "experiencePage"][0]{
  pageName,
  roles[]{ _key, title, organization, organizationUrl, period, bullets, hideBehindSeeMore },
  seeMoreLabel,
  seeLessLabel,
  educationHeading,
  education[]{ _key, title, organization, organizationUrl, period, bullets },
  certificationsHeading,
  certifications[]{ _key, name, issuer, date, credentialLinkText, credentialUrl },
  ${seo}
}`)

export const skillsPageQuery = defineQuery(`*[_id == "skillsPage"][0]{
  pageName,
  summary,
  mainStackHeading,
  aroundHeading,
  aiToolsHeading,
  groups[]{ _key, label, items },
  ${stackItems},
  workflowHeading,
  workflowSteps[]{ _key, title, body, accent },
  workflowSourceNote,
  ${seo}
}`)

export const aboutPageQuery = defineQuery(`{
  "about": *[_id == "aboutPage"][0]{
    pageName,
    body${richText},
    experienceHeading,
    educationHeading,
    certificationsHeading,
    stackStripHeading,
    stackStripLinkLabel,
    ${photos},
    photoColumnLinkLabel,
    photoColumnLinkHref,
    ${seo}
  },
  "experience": *[_id == "experiencePage"][0]{
    roles[]{ _key, title, organization, organizationUrl, period },
    educationHeading,
    education[]{ _key, title, organization, organizationUrl, period },
    certificationsHeading,
    certifications[]{ _key, name, issuer, date, credentialLinkText, credentialUrl }
  },
  "mainStack": *[_id == "skillsPage"][0].stackItems[section == "main"]{ _key, name, iconSlug }
}`)

export const photosPageQuery = defineQuery(`*[_id == "photosPage"][0]{
  pageName,
  intro,
  photos[defined(asset)]{
    ...${image},
    _key,
    locationLabel,
    "location": select(hideLocation == true => null, coalesce(location, asset->metadata.location)){lat, lng}
  },
  galleryAriaLabel,
  openPhotoLabel,
  previousPhotoLabel,
  nextPhotoLabel,
  closePhotoLabel,
  ${seo}
}`)

/** Redirects from Studio > Redirects. */
export const pathLookupQuery = defineQuery(`{
  "rules": *[_id == "redirects"][0].rules[]{ from, to, permanent }
}`)
