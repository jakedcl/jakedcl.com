import type {PortableTextBlock} from 'next-sanity'

export type ProjectTechItem = {_key?: string; name: string; iconSlug: string}

function blockPlainText(block: PortableTextBlock): string {
  if (block._type !== 'block' || !Array.isArray(block.children)) return ''
  const parts: string[] = []
  for (const child of block.children) {
    if (child && typeof child === 'object' && 'text' in child && typeof child.text === 'string') {
      const piece = child.text.trim()
      if (piece) parts.push(piece)
    }
  }
  return parts.join(' ')
}

function isBuiltWithHeading(block: PortableTextBlock): boolean {
  if (block._type !== 'block') return false
  const style = 'style' in block ? block.style : undefined
  if (style !== 'h3') return false
  return blockPlainText(block).trim().toLowerCase() === 'built with'
}

/** Drops trailing “Built with” heading + tech paragraph from project write-ups (pills cover that). */
export function stripTrailingBuiltWithDetails(blocks: PortableTextBlock[]): PortableTextBlock[] {
  const out = [...blocks]
  while (out.length > 0) {
    const last = out[out.length - 1]
    if (isBuiltWithHeading(last)) {
      out.pop()
      continue
    }
    if (last._type === 'block' && 'style' in last && last.style === 'normal') {
      if (out.length >= 2 && isBuiltWithHeading(out[out.length - 2])) {
        out.pop()
        out.pop()
        continue
      }
    }
    break
  }
  return out
}

function trimStrings(value: Array<string | null> | null | undefined): string[] {
  return (value ?? []).map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
}

/** Resolves project tech from Stack keys, else legacy free-text `builtWith` names. */
export function resolveProjectTech(
  techStackKeys: string[] | null | undefined,
  legacyBuiltWith: string[] | null | undefined,
  catalog: ProjectTechItem[],
): ProjectTechItem[] {
  const byKey = new Map<string, ProjectTechItem>()
  const byName = new Map<string, ProjectTechItem>()
  for (const item of catalog) {
    if (item._key) byKey.set(item._key, item)
    byName.set(item.name.toLowerCase(), item)
  }

  const keys = trimStrings(techStackKeys)
  if (keys.length > 0) {
    const resolved: ProjectTechItem[] = []
    for (const key of keys) {
      const item = byKey.get(key)
      if (item) resolved.push(item)
    }
    return resolved
  }

  const names = trimStrings(legacyBuiltWith)
  return names.map((name) => {
    const match = byName.get(name.toLowerCase())
    return match ?? {_key: undefined, name, iconSlug: ''}
  })
}