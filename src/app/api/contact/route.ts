import {NextResponse} from 'next/server'

import {readContactEmailConfig, sendContactEmailViaCloudflare} from '@/lib/cloudflareContactEmail'
import {clientIpFromHeaders, checkContactRateLimit} from '@/lib/contactRateLimit'
import {isHoneypotTripped, validateContactForm} from '@/lib/contactFormValidation'

const VALIDATION_MSG = {
  required: 'Required',
  email: 'Enter a valid email',
  messageShort: 'Message is too short',
  messageLong: 'Too long',
}

export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers)
  const limit = checkContactRateLimit(ip)
  if (!limit.allowed) {
    return NextResponse.json(
      {ok: false, error: 'rate_limited'},
      {status: 429, headers: limit.retryAfterSec ? {'Retry-After': String(limit.retryAfterSec)} : undefined},
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ok: false, error: 'invalid_json'}, {status: 400})
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ok: false, error: 'invalid_body'}, {status: 400})
  }

  const raw = body as Record<string, unknown>
  const input = {
    name: typeof raw.name === 'string' ? raw.name : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    message: typeof raw.message === 'string' ? raw.message : '',
    website: typeof raw.website === 'string' ? raw.website : '',
  }

  if (isHoneypotTripped(input.website)) {
    return NextResponse.json({ok: true})
  }

  const fieldErrors = validateContactForm(input, VALIDATION_MSG)
  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json({ok: false, error: 'validation', fieldErrors}, {status: 400})
  }

  const emailConfig = readContactEmailConfig()
  if (!emailConfig) {
    console.error(
      'contact: missing CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_EMAIL_API_TOKEN, or CONTACT_FROM_EMAIL',
    )
    return NextResponse.json({ok: false, error: 'misconfigured'}, {status: 503})
  }

  const send = await sendContactEmailViaCloudflare(emailConfig, input)
  if (!send.ok) {
    return NextResponse.json({ok: false, error: 'send_failed'}, {status: 502})
  }

  return NextResponse.json({ok: true})
}