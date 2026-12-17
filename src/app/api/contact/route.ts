import {NextResponse} from 'next/server'
import {Resend} from 'resend'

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

  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL || 'jake@dcldev.com'
  const from = process.env.CONTACT_FROM_EMAIL

  if (!apiKey || !from) {
    console.error('contact: missing RESEND_API_KEY or CONTACT_FROM_EMAIL')
    return NextResponse.json({ok: false, error: 'misconfigured'}, {status: 503})
  }

  const resend = new Resend(apiKey)
  const subject = `Portfolio contact from ${input.name.trim()}`
  const text = [
    `Name: ${input.name.trim()}`,
    `Email: ${input.email.trim()}`,
    '',
    input.message.trim(),
  ].join('\n')

  const {error} = await resend.emails.send({
    from,
    to: [to],
    replyTo: input.email.trim(),
    subject,
    text,
  })

  if (error) {
    console.error('contact: resend error', error)
    return NextResponse.json({ok: false, error: 'send_failed'}, {status: 502})
  }

  return NextResponse.json({ok: true})
}