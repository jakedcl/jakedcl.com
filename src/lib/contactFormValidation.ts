export type ContactFormInput = {
  name: string
  email: string
  message: string
  website?: string
}

export type ContactFormFieldErrors = Partial<Record<'name' | 'email' | 'message', string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateContactForm(
  input: ContactFormInput,
  messages: {required: string; email: string; messageShort: string; messageLong: string},
): ContactFormFieldErrors {
  const errors: ContactFormFieldErrors = {}
  const name = input.name.trim()
  const email = input.email.trim()
  const message = input.message.trim()

  if (!name) errors.name = messages.required
  else if (name.length > 120) errors.name = messages.messageLong

  if (!email) errors.email = messages.required
  else if (!EMAIL_RE.test(email) || email.length > 254) errors.email = messages.email

  if (!message) errors.message = messages.required
  else if (message.length < 10) errors.message = messages.messageShort
  else if (message.length > 5000) errors.message = messages.messageLong

  return errors
}

export function isHoneypotTripped(website: string | undefined): boolean {
  return Boolean(website?.trim())
}