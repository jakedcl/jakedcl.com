import config from '@/lib/globe/config.json'

// The static pages under /lab read the same globe config as the site:
// <script src="../lib/globe-config.js"> sets window.GLOBE_CONFIG.
export const dynamic = 'force-static'

export function GET() {
  return new Response(`window.GLOBE_CONFIG = ${JSON.stringify(config)};\n`, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  })
}
