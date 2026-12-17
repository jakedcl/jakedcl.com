export type ContactEmailConfig = {
  accountId: string
  apiToken: string
  fromAddress: string
  fromName: string
  toAddress: string
}

export function readContactEmailConfig(): ContactEmailConfig | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const apiToken = process.env.CLOUDFLARE_EMAIL_API_TOKEN?.trim()
  const fromAddress = process.env.CONTACT_FROM_EMAIL?.trim()
  const fromName = process.env.CONTACT_FROM_NAME?.trim() || 'jakedcl.com'
  const toAddress = process.env.CONTACT_TO_EMAIL?.trim() || 'jake@dcldev.com'

  if (!accountId || !apiToken || !fromAddress) return null

  return {accountId, apiToken, fromAddress, fromName, toAddress}
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

type CloudflareSendResponse = {
  success?: boolean
  errors?: Array<{code?: number; message?: string}>
}

export async function sendContactEmailViaCloudflare(
  config: ContactEmailConfig,
  payload: {name: string; email: string; message: string},
): Promise<{ok: true} | {ok: false; reason: 'api_error' | 'http_error'}> {
  const name = payload.name.trim()
  const email = payload.email.trim()
  const message = payload.message.trim()
  const subject = `Portfolio contact from ${name}`

  const text = [`Name: ${name}`, `Email: ${email}`, '', message].join('\n')
  const html = [
    '<p>',
    `<strong>Name:</strong> ${escapeHtml(name)}<br>`,
    `<strong>Email:</strong> ${escapeHtml(email)}`,
    '</p>',
    `<p>${escapeHtml(message).replaceAll('\n', '<br>\n')}</p>`,
  ].join('\n')

  const url = `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/email/sending/send`

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: config.toAddress,
        from: {address: config.fromAddress, name: config.fromName},
        reply_to: email,
        subject,
        text,
        html,
      }),
    })
  } catch (error) {
    console.error('contact: cloudflare fetch failed', error)
    return {ok: false, reason: 'http_error'}
  }

  let body: CloudflareSendResponse | null = null
  try {
    body = (await response.json()) as CloudflareSendResponse
  } catch {
    body = null
  }

  if (!response.ok) {
    console.error('contact: cloudflare http error', response.status, body?.errors)
    return {ok: false, reason: 'http_error'}
  }

  if (!body?.success) {
    console.error('contact: cloudflare api error', body?.errors)
    return {ok: false, reason: 'api_error'}
  }

  return {ok: true}
}