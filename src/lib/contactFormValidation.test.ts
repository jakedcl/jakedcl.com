import {describe, expect, it} from 'vitest'

import {isHoneypotTripped, validateContactForm} from '@/lib/contactFormValidation'

const MSG = {
  required: 'Required',
  email: 'Bad email',
  messageShort: 'Short',
  messageLong: 'Long',
}

describe('validateContactForm', () => {
  it('accepts valid input', () => {
    expect(
      validateContactForm(
        {name: 'Ada', email: 'ada@example.com', message: 'Hello there — interested in working together.'},
        MSG,
      ),
    ).toEqual({})
  })

  it('flags missing fields', () => {
    const errors = validateContactForm({name: '', email: '', message: ''}, MSG)
    expect(errors.name).toBe(MSG.required)
    expect(errors.email).toBe(MSG.required)
    expect(errors.message).toBe(MSG.required)
  })
})

describe('isHoneypotTripped', () => {
  it('detects filled honeypot', () => {
    expect(isHoneypotTripped('')).toBe(false)
    expect(isHoneypotTripped('spam')).toBe(true)
  })
})