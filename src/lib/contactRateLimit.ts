type Bucket = { count: number; resetAt: number }

const store = new Map<string, Bucket>()

const WINDOW_MS = 15 * 60 * 1000
const MAX_REQUESTS = 8

export function checkContactRateLimit(key: string): {allowed: boolean; retryAfterSec?: number} {
  const now = Date.now()
  const bucket = store.get(key)

  if (!bucket || now >= bucket.resetAt) {
    store.set(key, {count: 1, resetAt: now + WINDOW_MS})
    return {allowed: true}
  }

  if (bucket.count >= MAX_REQUESTS) {
    return {allowed: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000)}
  }

  bucket.count += 1
  return {allowed: true}
}

/** Test-only: clear in-memory buckets. */
export function resetContactRateLimitForTests() {
  store.clear()
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'unknown'
}