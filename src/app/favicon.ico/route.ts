import { globeIconResponse } from '@/lib/globe/icons'

// Browsers ask for /favicon.ico on their own. The icon is drawn from the globe config, so it
// no longer redirects (a cached redirect used to be served as an empty file on Vercel).
export const dynamic = 'force-static'

export function GET() {
  return globeIconResponse(32)
}
