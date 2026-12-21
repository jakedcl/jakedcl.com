export const INTRO_START = 0.28
const FIRST_WORD_GAPS = [0.22, 0.21, 0.5]
const WORD_BREAK = 0.26
const LATER_WORD_GAPS = [0.09, 0.16]

/** Beat after the last letter before the final caret hides (full motion). */
export const INTRO_FINAL_CARET_TAIL_S = 0.6

function round(value: number) {
  return Math.round(value * 100) / 100
}

export function letterDelays(words: string[]): number[][] {
  let t = INTRO_START
  return words.map((word, w) =>
    Array.from(word).map((_, i) => {
      if (w === 0 && i === 0) return round(t)
      if (i === 0) t += WORD_BREAK
      else if (w === 0) t += FIRST_WORD_GAPS[(i - 1) % FIRST_WORD_GAPS.length]
      else t += LATER_WORD_GAPS[(i - 1) % LATER_WORD_GAPS.length]
      return round(t)
    }),
  )
}

export type IntroCaretTiming = {
  /** When the caret life animation starts (seconds). */
  start: number
  /** When the caret hides — next word's first letter, or last letter + tail. */
  end: number
  /** `end - start`, minimum 0.01s for valid CSS duration. */
  duration: number
}

/** One caret per word; lifetimes abut with no overlap. */
export function introCaretTimings(words: string[]): IntroCaretTiming[] {
  if (words.length === 0) return []

  const delays = letterDelays(words)
  const lastWord = delays.at(-1) ?? []
  const lastLetter = lastWord.at(-1) ?? INTRO_START

  return words.map((_, w) => {
    const start = w === 0 ? INTRO_START : (delays[w]?.[0] ?? INTRO_START)
    const end =
      w < words.length - 1
        ? (delays[w + 1]?.[0] ?? start)
        : round(lastLetter + INTRO_FINAL_CARET_TAIL_S)
    const duration = Math.max(0.01, round(end - start))
    return {start: round(start), end: round(end), duration}
  })
}