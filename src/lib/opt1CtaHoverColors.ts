import {INK, PAPER, SIGNAL_COLORS, type SignalColor} from '@/lib/signalPalette'

const WCAG_AA = 4.5

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function channelLuminance(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground)
  const l2 = relativeLuminance(background)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function meetsAa(text: string, fill: string): boolean {
  return contrastRatio(text, fill) >= WCAG_AA
}

const TEXT_POOL = [...SIGNAL_COLORS, INK, PAPER] as const

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]!
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Fill = one signal color; text = another pool color with WCAG AA 4.5:1 on that fill. */
export function pickOpt1CtaHoverColors(rng: () => number = Math.random): {
  fill: SignalColor
  text: string
} {
  const fill = pickRandom(SIGNAL_COLORS, rng)
  const candidates = shuffle(
    TEXT_POOL.filter((c) => c !== fill),
    rng,
  )

  for (const text of candidates) {
    if (meetsAa(text, fill)) return {fill, text}
  }

  if (meetsAa(INK, fill)) return {fill, text: INK}
  if (meetsAa(PAPER, fill)) return {fill, text: PAPER}

  // Last resort: another signal fill that pairs with ink (should be unreachable).
  const altFill = SIGNAL_COLORS.find((c) => c !== fill && meetsAa(INK, c)) ?? SIGNAL_COLORS[0]
  return {fill: altFill, text: INK}
}