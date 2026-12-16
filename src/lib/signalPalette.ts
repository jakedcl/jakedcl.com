/** Signal Max accent palette (matches :root in globals.css and signal cursor trail). */

export const SIGNAL_YELLOW = '#f5c518'
export const SIGNAL_BLUE = '#0066ff'
export const SIGNAL_RED = '#e10600'
export const SIGNAL_GREEN = '#00a651'

export const SIGNAL_COLORS = [SIGNAL_YELLOW, SIGNAL_BLUE, SIGNAL_RED, SIGNAL_GREEN] as const

export type SignalColor = (typeof SIGNAL_COLORS)[number]

export const INK = '#0a0a0a'
export const PAPER = '#f6f3ec'