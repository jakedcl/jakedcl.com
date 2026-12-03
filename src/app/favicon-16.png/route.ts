import { globeIconResponse } from '@/lib/globe/icons'

// The 16px tab icon (the simplest globe), for standard-density screens.
export const dynamic = 'force-static'

export function GET() {
  return globeIconResponse(16)
}
