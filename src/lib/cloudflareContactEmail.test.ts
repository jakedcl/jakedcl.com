import {afterEach, beforeEach, describe, expect, it} from 'vitest'

import {escapeHtml, readContactEmailConfig} from '@/lib/cloudflareContactEmail'

const ENV_KEYS = ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_EMAIL_API_TOKEN', 'CONTACT_FROM_EMAIL'] as const

describe('readContactEmailConfig', () => {
  let saved: Record<string, string | undefined>

  beforeEach(() => {
    saved = {}
    for (const key of ENV_KEYS) saved[key] = process.env[key]
    delete process.env.CLOUDFLARE_ACCOUNT_ID
    delete process.env.CLOUDFLARE_EMAIL_API_TOKEN
    delete process.env.CONTACT_FROM_EMAIL
  })

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })

  it('returns null when required env is missing', () => {
    expect(readContactEmailConfig()).toBeNull()
  })
})

describe('escapeHtml', () => {
  it('escapes markup', () => {
    expect(escapeHtml('<script>"&"</script>')).toBe('&lt;script&gt;&quot;&amp;&quot;&lt;/script&gt;')
  })
})