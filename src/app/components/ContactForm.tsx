'use client'

import {useId, useState, type FormEvent} from 'react'

import type {ContactFormLabels} from '@/lib/contactFormDefaults'
import {validateContactForm} from '@/lib/contactFormValidation'
import Opt1SignalCtaButton from '@/app/components/Opt1SignalCtaButton'

export type ContactFormProps = {
  labels: ContactFormLabels
  onSuccess?: () => void
}

type FieldErrors = Partial<Record<'name' | 'email' | 'message', string>>

export default function ContactForm({labels, onSuccess}: ContactFormProps) {
  const baseId = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(false)
  const [sent, setSent] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting || sent) return
    setServerError(false)
    setFieldErrors({})

    const localErrors = validateContactForm(
      {name, email, message},
      {
        required: 'Required',
        email: 'Enter a valid email',
        messageShort: 'Message is too short',
        messageLong: 'Too long',
      },
    )
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, email, message, website}),
      })
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean
        fieldErrors?: FieldErrors
        error?: string
      } | null

      if (res.ok && data?.ok) {
        setSent(true)
        onSuccess?.()
        return
      }

      if (data?.fieldErrors) {
        setFieldErrors(data.fieldErrors)
        return
      }

      setServerError(true)
    } catch {
      setServerError(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <p className="contact-modal__success" role="status">
        {labels.successMessage}
      </p>
    )
  }

  return (
    <form className="contact-modal__form" onSubmit={onSubmit} noValidate>
      <div className="contact-modal__honeypot" aria-hidden>
        <label htmlFor={`${baseId}-website`}>Website</label>
        <input
          id={`${baseId}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="contact-modal__field">
        <label className="contact-modal__label" htmlFor={`${baseId}-name`}>
          {labels.nameLabel}
        </label>
        <input
          id={`${baseId}-name`}
          className="contact-modal__input"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? `${baseId}-name-error` : undefined}
        />
        {fieldErrors.name ? (
          <p className="contact-modal__field-error" id={`${baseId}-name-error`} role="alert">
            {fieldErrors.name}
          </p>
        ) : null}
      </div>

      <div className="contact-modal__field">
        <label className="contact-modal__label" htmlFor={`${baseId}-email`}>
          {labels.emailLabel}
        </label>
        <input
          id={`${baseId}-email`}
          className="contact-modal__input"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? `${baseId}-email-error` : undefined}
        />
        {fieldErrors.email ? (
          <p className="contact-modal__field-error" id={`${baseId}-email-error`} role="alert">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="contact-modal__field">
        <label className="contact-modal__label" htmlFor={`${baseId}-message`}>
          {labels.messageLabel}
        </label>
        <textarea
          id={`${baseId}-message`}
          className="contact-modal__textarea"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={fieldErrors.message ? true : undefined}
          aria-describedby={fieldErrors.message ? `${baseId}-message-error` : undefined}
        />
        {fieldErrors.message ? (
          <p className="contact-modal__field-error" id={`${baseId}-message-error`} role="alert">
            {fieldErrors.message}
          </p>
        ) : null}
      </div>

      {serverError ? (
        <p className="contact-modal__error" role="alert">
          {labels.errorMessage}
        </p>
      ) : null}

      <div className="contact-modal__actions">
        <Opt1SignalCtaButton type="submit" variant="solid" disabled={submitting}>
          {labels.sendLabel}
        </Opt1SignalCtaButton>
      </div>
    </form>
  )
}