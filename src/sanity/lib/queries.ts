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

const search = `search{ title, description }`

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
  widget,
  dataUrl,
  stopId,
  caption,
  fallbackImage{ alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height }
}`

const stackItems = `stackItems[]{ _key, name, iconSlug, section }`

/** My info, or the old documents it replaces until the Studio Hub button has copied them. */
const myInfoOr = (fields: string, old: string) => `coalesce(*[_id == "myInfo"][0]{${fields}}, {${old}})`

const links = `[]{ _key, label, href }`

/** Everything every page needs: who Jake is, the menu, and search & sharing settings. */
export const siteQuery = defineQuery(`{
  "me": ${myInfoOr(
    `name, title, shortBio, links${links}`,
    `...*[_id == "siteGlobals"][0]{ name, "title": tagline, "links": footerLinks${links} },
    ...*[_id == "homePage"][0]{ "shortBio": array::join([headline, intro][defined(@) && @ != ""], ". ") }`,
  )},
  "bigTitle": *[_id == "siteGlobals"][0].bigTitle,
  "menu": coalesce(*[_id == "siteGlobals"][0].menu{ overview, work, photos, about }, {
    "overview": *[_id == "siteGlobals"][0].overviewNavLabel,
    "work": *[_id == "projectsPage"][0].pageName,
    "photos": coalesce(*[_id == "siteGlobals"][0].photosNavLabel, *[_id == "photosPage"][0].pageName),
    "about": *[_id == "aboutPage"][0].pageName
  }),
  "seo": *[_id == "seoSettings"][0]{
    siteUrl, allowIndexing, hiddenPaths, keywords,
    "shareImage": shareImage${image},
    cardTopLine, cardGreenWord,
    "pages": pages{
      home{ title, description },
      work{ title, description },
      photos{ title, description },
      about{ title, description }
    }
  }
}`)

export const homeQuery = defineQuery(`{
  "page": *[_id == "homePage"][0]{ emailMeLabel, seeWorkLabel, githubLabel, workExplainedHeading, allProjectsLinkLabel, featuredDetailsLinkLabel },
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

const projectTraits = `trait, isClientWork, traitNote`

const workFilterLabelsProjection = `traitFilterAllLabel,
  traitFilterToolLabel,
  traitFilterWebsiteLabel,
  traitFilterClientWorkLabel,
  traitClientBadgeLabel,
  traitFilterAriaLabel,
  traitFilterEmptyMessage`

export const workFilterLabelsQuery = defineQuery(`*[_id == "projectsPage"][0]{${workFilterLabelsProjection}}`)

export const projectsPageQuery = defineQuery(`{
  "filterLabels": *[_id == "projectsPage"][0]{${workFilterLabelsProjection}},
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

/** One project's own page. */
export const projectPageQuery = defineQuery(`{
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
    ${search}
  }
}`)

/** Page addresses of every project, in list order (static generation and the sitemap). */
export const projectSlugsQuery = defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderRank asc).slug.current`)

export const skillsPageQuery = defineQuery(`*[_id == "skillsPage"][0]{
  ${stackItems},
  workflowHeading,
  workflowSteps[]{ _key, title, body, accent },
  workflowSourceNote
}`)

const resume = `roles[]{ _key, title, organization, organizationUrl, period },
    education[]{ _key, title, organization, organizationUrl, period },
    certifications[]{ _key, name, issuer, date, credentialLinkText, credentialUrl }`

export const aboutPageQuery = defineQuery(`${myInfoOr(
  `"body": longBio${richText}, ${photos}, ${resume}`,
  `...*[_id == "aboutPage"][0]{ body${richText}, ${photos} }, ...*[_id == "experiencePage"][0]{ ${resume} }`,
)}`)

export const photosPageQuery = defineQuery(`*[_id == "photosPage"][0]{
  intro,
  photos[defined(asset)]{
    ...${image},
    _key,
    "color": asset->metadata.palette.dominant.background,
    locationLabel,
    "location": select(hideLocation == true => null, coalesce(location, asset->metadata.location)){lat, lng}
  }
}`)

/** Redirects from Studio > Redirects. */
export const pathLookupQuery = defineQuery(`{
  "rules": *[_id == "redirects"][0].rules[]{ from, to, permanent }
}`)
