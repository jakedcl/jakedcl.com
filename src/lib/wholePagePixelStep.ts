/**
 * Static whole-page fine 8-bit pixel stair-stepping (experimental).
 * Grid sampling + hold — no feDisplacementMap (avoids wavy border warping).
 */

export const WHOLE_PAGE_PIXEL_STEP = {
  /** Sample-and-hold cell size in device pixels (2 = fine 8-bit). */
  cellSize: 2,
  /** Center sample: 1×1 flood dot per cell, then dilate to fill the cell. */
  dotSize: 1,
  /** feMorphology dilate radius; dotSize + 2×radius should equal cellSize. */
  dilateRadius: 0.5,
  /** Hard-edge alpha quantization after grid hold (keeps borders, crisp letter steps). */
  alphaSteps: [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.92, 1] as const,
  /** Whether to run the alpha snap pass after grid quantization. */
  alphaSnap: true,
  /**
   * Blend quantized output over SourceGraphic (arithmetic composite).
   * ~0.45 / 0.55 ≈ 45% effect — dial back from full-strength while keeping the same chain.
   */
  quantizeMix: 0.45,
  sourceMix: 0.55,
} as const

export function alphaStepsTable(steps: readonly number[]): string {
  return steps.join(' ')
}

/** Align tile phase so cells snap to viewport/device pixels (helps 1px borders). */
export function gridPhaseForSurface(surface: HTMLElement, cellSize: number): {
  phaseX: number
  phaseY: number
} {
  const rect = surface.getBoundingClientRect()
  const mod = (n: number) => {
    const m = n % cellSize
    return m < 0 ? m + cellSize : m
  }
  return {
    phaseX: mod(-rect.left),
    phaseY: mod(-rect.top),
  }
}

export type GridQuantizeVariant = {
  cellSize: number
  dotSize: number
  dilateRadius: number
  alphaSnap: boolean
}

/** Named presets for local Playwright comparison (default export uses WHOLE_PAGE_PIXEL_STEP). */
export const GRID_QUANTIZE_VARIANTS = {
  fine2_alpha: {
    cellSize: 2,
    dotSize: 1,
    dilateRadius: 0.5,
    alphaSnap: true,
  },
  fine2_dot2: {
    cellSize: 2,
    dotSize: 2,
    dilateRadius: 0,
    alphaSnap: true,
  },
  alphaOnly: {
    cellSize: 1,
    dotSize: 1,
    dilateRadius: 0,
    alphaSnap: true,
  },
} as const satisfies Record<string, GridQuantizeVariant>