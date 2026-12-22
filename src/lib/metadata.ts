import type {Metadata} from 'next'

import type {SearchText, Seo, Site} from '@/lib/content'

/** “Jake DeCore-Lurker | Full stack software developer” */
function whoLine(site: Site): string {
  return [site.name, site.tagline].filter(Boolean).join(' | ')
}

/**
 * Google and link-preview text, filled in from My info. `page` is the page or project name
 * (empty for the homepage). Studio's optional “Different text” boxes win when filled.
 */
export function autoSeo(site: Site, page: string, description: string, custom: SearchText): Seo {
  const finalDescription = custom.description || description
  return {
    title: custom.title || [page, whoLine(site)].filter(Boolean).join(' · '),
    description: finalDescription,
    shareTitle: custom.title || page || whoLine(site),
    shareDescription: finalDescription,
  }
}

/** The share picture for every page: the uploaded image, or the generated card. */
export function shareImages(site: Site) {
  const altText = [site.name, site.tagline].filter(Boolean).join(', ')
  const alt = altText ? {alt: altText} : {}
  if (site.shareImage) {
    return [
      {
        url: site.shareImage.url,
        ...(site.shareImage.width ? {width: site.shareImage.width} : {}),
        ...(site.shareImage.height ? {height: site.shareImage.height} : {}),
        ...alt,
      },
    ]
  }
  return [{url: '/opengraph-image', width: 1200, height: 630, ...alt}]
}

/** Title, description, canonical, and link preview for one page, from autoSeo. */
export function pageMetadata(
  site: Site,
  seo: Seo,
  path: string,
  type: 'website' | 'article' = 'website',
): Metadata {
  return {
    title: seo.title || null,
    description: seo.description || null,
    alternates: {canonical: path},
    openGraph: {
      type,
      locale: 'en_US',
      ...(site.siteUrl ? {url: path === '/' ? site.siteUrl : `${site.siteUrl}${path}`} : {}),
      ...(seo.shareTitle ? {title: seo.shareTitle} : {}),
      ...(seo.shareDescription ? {description: seo.shareDescription} : {}),
      ...(site.name ? {siteName: site.name} : {}),
      images: shareImages(site),
    },
  }
}
