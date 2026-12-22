import type { CSSProperties } from 'react'

import {
  INTRO_START,
  introCaretTimings,
  letterDelays,
} from '@/lib/introNameTiming'

import HeaderGlobe from './HeaderGlobe'

// Types the Big title from Site Settings, one letter at a time, then draws the ink rule.
// The rhythm was tuned on JAKE DCL: the first word goes fast-fast-hitch, a breath
// between words, then the later words go quick. Other titles reuse the same rhythm.
// The net globe zaps in after the last letter. Reduced motion shows the final state (see .intro-name in globals.css).

function round(value: number) {
  return Math.round(value * 100) / 100
}

/** Milliseconds until the typed title and ink rule finish (full motion). */
export function introTypingDoneMs(title: string): number {
  const words = title.split(/\s+/).filter(Boolean)
  if (words.length === 0) return 0
  const delays = letterDelays(words)
  const last = delays.at(-1)?.at(-1) ?? INTRO_START
  const ruleEnd = last + 0.01 + 0.8
  return Math.ceil(ruleEnd * 1000)
}

/** Seconds until the net globe zaps in, just after the last letter. */
export function introGlobeDelaySeconds(title: string): number {
  const words = title.split(/\s+/).filter(Boolean)
  return round((letterDelays(words).at(-1)?.at(-1) ?? INTRO_START) + 0.35)
}

export default function IntroName({
  title,
  compact = false,
  ready = false,
}: {
  title: string
  compact?: boolean
  /** Final typed state with underline drawn — no typewriter replay. */
  ready?: boolean
}) {
  const words = title.split(/\s+/).filter(Boolean)
  if (words.length === 0) return null

  const delays = letterDelays(words)
  const carets = introCaretTimings(words)
  const last = delays.at(-1)?.at(-1) ?? INTRO_START
  const style = {
    '--intro-rule-delay': `${round(last + 0.01)}s`,
  } as CSSProperties

  return (
    <h1
      aria-label={words.join(' ')}
      className={[
        compact ? 'intro-name intro-name--compact' : 'intro-name',
        ready ? 'intro-name--ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      {words.map((word, w) => {
        const caret = carets[w]
        return (
          <span
            key={`${word}-${w}`}
            className={w === 0 ? 'intro-word' : 'intro-word intro-dcl'}
          >
            <span className="intro-glyphs">
              {Array.from(word).map((letter, i) => (
                <span
                  key={i}
                  className="hero-letter"
                  style={{ animationDelay: `${delays[w][i]}s` }}
                >
                  {letter}
                </span>
              ))}
              <span
                className="hero-caret"
                aria-hidden
                style={
                  {
                    '--intro-caret-life-delay': `${caret.start}s`,
                    '--intro-caret-life-duration': `${caret.duration}s`,
                  } as CSSProperties
                }
              />
            </span>
          </span>
        )
      })}
      <HeaderGlobe zap={!ready} zapDelaySeconds={introGlobeDelaySeconds(title)} />
    </h1>
  )
}
