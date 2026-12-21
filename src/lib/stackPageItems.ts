import type {StackIconRef} from '@/lib/content'

export type StackItemRaw = {
  _key?: string
  name?: string | null
  iconSlug?: string | null
  roleLabel?: string | null
  section?: string | null
}

const LEGACY_SECTIONS = new Set(['main', 'around', 'ai'])

function normalizeStackItemName(name: string): string {
  return name.trim().toLowerCase()
}

function text(value: string | null | undefined): string {
  return (value ?? '').trim()
}

function parseStackItems(
  value: StackItemRaw[] | null | undefined,
): StackIconRef[] {
  const items: StackIconRef[] = []
  for (const item of value ?? []) {
    const name = text(item.name)
    if (!name) continue
    items.push({
      _key: item._key,
      name,
      iconSlug: text(item.iconSlug),
    })
  }
  return items
}

/** Merges main, around, and AI stack lists in order, deduping by normalized name. */
export function mergeStackPageItems(
  mainStack: StackIconRef[],
  aroundStack: StackIconRef[],
  aiTools: StackIconRef[],
): StackIconRef[] {
  const seen = new Set<string>()
  const merged: StackIconRef[] = []

  for (const item of [...mainStack, ...aroundStack, ...aiTools]) {
    const key = normalizeStackItemName(item.name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push({_key: item._key, name: item.name, iconSlug: item.iconSlug})
  }

  return merged
}

/**
 * One equal-weight list for About: uses document order when legacy Section values are absent,
 * otherwise merges main → around → AI (live data until Studio order is consolidated).
 */
export function resolveUnifiedStackItems(
  stackItems: StackItemRaw[] | null | undefined,
): StackIconRef[] {
  const all = stackItems ?? []
  if (all.length === 0) return []

  const usesLegacySections = all.some((item) => LEGACY_SECTIONS.has(text(item.section)))
  if (!usesLegacySections) {
    return parseStackItems(all)
  }

  const bySection = (section: string) =>
    parseStackItems(all.filter((item) => text(item.section) === section))

  return mergeStackPageItems(bySection('main'), bySection('around'), bySection('ai'))
}