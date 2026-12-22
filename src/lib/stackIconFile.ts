import {readFileSync, readdirSync} from 'node:fs'
import path from 'node:path'

import {stackIconSrc} from '@/lib/stackIcon'

/** Server only. next.config.ts ships this folder with the pages (`outputFileTracingIncludes`). */
const FOLDER = path.join(process.cwd(), 'public', 'stack-icons')

let icons: Map<string, string> | null | undefined

function loadIcons(): Map<string, string> | null {
  try {
    return new Map(
      readdirSync(FOLDER)
        .filter((file) => file.endsWith('.svg'))
        .map((file) => {
          const svg = readFileSync(path.join(FOLDER, file), 'utf8')
          return [`/stack-icons/${file}`, `data:image/svg+xml,${encodeURIComponent(svg)}`]
        }),
    )
  } catch {
    return null
  }
}

/**
 * The icon itself as a data address, so icons arrive with the page instead of one request each.
 * Null when there is no such icon. Falls back to the file address if the folder is not readable.
 */
export function stackIconData(slug: string): string | null {
  const src = stackIconSrc(slug)
  if (!src) return null
  if (icons === undefined) icons = loadIcons()
  return icons ? (icons.get(src) ?? null) : src
}
