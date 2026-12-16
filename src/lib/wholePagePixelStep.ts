/**
 * Lightweight whole-page grain (replaces the old SVG grid-quantize filter).
 * Tuned to approximate ~20% subtle 8-bit texture without filtering live content.
 */

/** 8×8 sample-and-hold style noise tile (2×2 cells), PNG. */
export const PORTFOLIO_GRAIN_TILE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAS0lEQVR42oXKMQoAIQwAQf//vSBBxMI6hYWIpDq5hdQpBrbYYmbf75yDtRbcHSUdIvbeqLXi3ot8iGitQUQwxkA+RKgq5pzovSMdHjFM7QHx/a/GAAAAAElFTkSuQmCC'

export const PORTFOLIO_GRAIN_OVERLAY = {
  /** Fixed overlay strength (similar to old quantizeMix 0.2). */
  opacity: 0.2,
  /** Coarse cell layer size in CSS pixels. */
  tileSizePx: 8,
  /** Secondary fine paper noise pass (multiply). */
  fineNoiseOpacity: 0.07,
} as const

/** @deprecated Presets were for SVG filter experiments; kept for local comparisons only. */
export const WHOLE_PAGE_PIXEL_STEP = {
  cellSize: 2,
  dotSize: 1,
  dilateRadius: 0.5,
  alphaSteps: [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.92, 1] as const,
  alphaSnap: true,
  quantizeMix: 0.2,
  sourceMix: 0.8,
} as const

export function alphaStepsTable(steps: readonly number[]): string {
  return steps.join(' ')
}