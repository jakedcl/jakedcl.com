'use client'

import {useRef, useState} from 'react'
import {insert, PatchEvent, setIfMissing, type ArrayOfObjectsInputProps, useClient} from 'sanity'

import {apiVersion} from '@/sanity/env'
import {preparePhotoUpload} from '@/sanity/lib/preparePhotoUpload'

export default function PhotoBatchInput(props: ArrayOfObjectsInputProps) {
  const client = useClient({apiVersion})
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState('')
  const [failures, setFailures] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function uploadPhotos(files: File[]) {
    if (busy || props.readOnly || files.length === 0) return

    setBusy(true)
    setFailures([])
    let uploaded = 0

    for (const [index, file] of files.entries()) {
      setProgress(`Uploading photo ${index + 1} of ${files.length}…`)
      try {
        const {upload, location} = await preparePhotoUpload(file)
        const asset = await client.assets.upload('image', upload, {
          filename: upload.name,
          extract: ['blurhash', 'thumbhash', 'lqip', 'palette', 'location'],
        })
        props.onChange(PatchEvent.from([
          setIfMissing([]),
          insert([{
            _type: 'image',
            _key: crypto.randomUUID(),
            asset: {_type: 'reference', _ref: asset._id},
            ...(location ? {location: {_type: 'geopoint', ...location}} : {}),
          }], 'after', [-1]),
        ]))
        uploaded++
      } catch {
        setFailures((previous) => [...previous, file.name])
      }
    }

    setProgress(uploaded ? `Added ${uploaded} of ${files.length} photos. Publish when ready.` : '')
    setBusy(false)
  }

  return (
    <>
      {!props.readOnly && (
        <div className="mb-3">
          <input
            ref={input}
            type="file"
            hidden
            multiple
            accept="image/*,.heic,.heif"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? [])
              event.currentTarget.value = ''
              void uploadPhotos(files)
            }}
          />
          <button
            type="button"
            disabled={busy}
            className="rounded border border-current px-3 py-2 text-sm font-semibold disabled:opacity-50"
            onClick={() => input.current?.click()}
          >
            Upload photos
          </button>
          {progress && <p className="mt-2 text-sm" role="status">{progress}</p>}
          {failures.length > 0 && (
            <p className="mt-2 text-sm" role="alert">
              Could not upload {failures.join(', ')}. Try selecting those files again.
            </p>
          )}
        </div>
      )}
      {props.renderDefault(props)}
    </>
  )
}
