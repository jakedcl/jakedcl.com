'use client'

import {useState} from 'react'

import ContactModal from '@/app/components/ContactModal'
import Opt1SignalCtaButton from '@/app/components/Opt1SignalCtaButton'
import type {ContactFormLabels} from '@/lib/contactFormDefaults'

type Props = {
  buttonLabel: string
  modalTitle: string
  formLabels: ContactFormLabels
}

export default function HomeContactCta({buttonLabel, modalTitle, formLabels}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Opt1SignalCtaButton variant="solid" onClick={() => setOpen(true)}>
        {buttonLabel}
      </Opt1SignalCtaButton>
      <ContactModal
        open={open}
        onClose={() => setOpen(false)}
        title={modalTitle}
        labels={formLabels}
      />
    </>
  )
}