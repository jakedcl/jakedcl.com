/** Mirrors Sanity `initialValue` on homePage.contactForm — used when fields are still empty in the dataset. */
export const CONTACT_FORM_DEFAULTS = {
  modalTitle: 'Contact',
  nameLabel: 'Name',
  emailLabel: 'Email',
  messageLabel: 'Message',
  sendLabel: 'Send',
  successMessage: 'Thanks — your message was sent.',
  errorMessage: 'Something went wrong. Try again in a moment.',
  closeLabel: 'Close',
} as const

export type ContactFormLabels = {
  [K in keyof typeof CONTACT_FORM_DEFAULTS]: string
}

export function contactFormLabelsFrom(
  raw: Partial<Record<keyof ContactFormLabels, string | null | undefined>> | null | undefined,
  text: (value: string | null | undefined) => string,
): ContactFormLabels {
  const keys = Object.keys(CONTACT_FORM_DEFAULTS) as (keyof ContactFormLabels)[]
  return Object.fromEntries(
    keys.map((key) => {
      const value = text(raw?.[key])
      return [key, value || CONTACT_FORM_DEFAULTS[key]]
    }),
  ) as ContactFormLabels
}