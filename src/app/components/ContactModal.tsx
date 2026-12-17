'use client'

import {useEffect, useRef, useState, type MouseEvent, type RefObject} from 'react'

import ContactForm, {type ContactFormProps} from '@/app/components/ContactForm'
import type {ContactFormLabels} from '@/lib/contactFormDefaults'
import {useFocusTrap} from '@/lib/useFocusTrap'

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" aria-hidden className="block">
      <path
        d="M6 6l12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export type ContactModalProps = {
  open: boolean
  onClose: () => void
  labels: ContactFormLabels
  title: string
} & Pick<ContactFormProps, 'onSuccess'>

export default function ContactModal({open, onClose, labels, title, onSuccess}: ContactModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [formKey, setFormKey] = useState(0)

  useFocusTrap(panelRef, open)

  const handleClose = () => {
    setFormKey((k) => k + 1)
    onClose()
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  const onDialogClose = () => {
    onClose()
  }

  const onBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) handleClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="contact-modal"
      aria-labelledby="contact-modal-title"
      onClose={onDialogClose}
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
      onClick={onBackdropClick}
    >
      <div
        ref={panelRef}
        className="contact-modal__panel"
        onClick={(event) => event.stopPropagation()}
      >
        <ContactModalHeader title={title} closeLabel={labels.closeLabel} closeRef={closeRef} onClose={handleClose} />
        <ContactForm key={formKey} labels={labels} onSuccess={onSuccess} />
      </div>
    </dialog>
  )
}

function ContactModalHeader({
  title,
  closeLabel,
  closeRef,
  onClose,
}: {
  title: string
  closeLabel: string
  closeRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
}) {
  return (
    <header className="contact-modal__head">
      <h2 id="contact-modal-title" className="contact-modal__title">
        {title}
      </h2>
      <button
        ref={closeRef}
        type="button"
        className="contact-modal__close"
        onClick={onClose}
        aria-label={closeLabel}
      >
        <CloseIcon />
      </button>
    </header>
  )
}