import type { ImageLoader } from 'next/image'

import { sanityCdnImageSrc } from '@/lib/safeWeb'

// Per-image next/image loader for Sanity URLs. Applied on SanityImage only.
// Sanity's CDN resizes for free; local /public assets keep the default optimizer.
const sanityImageLoader: ImageLoader = ({ src, width, quality }) => {
  return sanityCdnImageSrc(src, width, quality)
}

export default sanityImageLoader