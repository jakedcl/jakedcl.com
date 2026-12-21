const UNITS = ['B', 'KB', 'MB', 'GB'] as const

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value >= 100 || unit === 0 ? value.toFixed(0) : value.toFixed(1)} ${UNITS[unit]}`
}

export function formatCompressionSummary(originalTotal: number, outputTotal: number): string {
  if (outputTotal >= originalTotal || originalTotal <= 0) {
    return `${formatBytes(originalTotal)} (no compression applied)`
  }
  const saved = Math.round((1 - outputTotal / originalTotal) * 100)
  return `${formatBytes(originalTotal)} → ${formatBytes(outputTotal)} (saved ${saved}%)`
}