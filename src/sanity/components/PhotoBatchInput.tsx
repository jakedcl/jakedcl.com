'use client'

import {useRef, useState} from 'react'
import {insert, PatchEvent, setIfMissing, type ArrayOfObjectsInputProps, useClient} from 'sanity'

import {apiVersion} from '@/sanity/env'
import {formatCompressionSummary} from '@/sanity/lib/formatBytes'
import {photoItemsFromFileList} from '@/sanity/lib/photoFileCollect'
import {
  createInitialPhotoUploadProgress,
  fetchExistingPhotos,
  runPhotoBatchUpload,
  type PhotoBatchFailure,
  type PhotoGalleryImageItem,
} from '@/sanity/lib/photoBatchUpload'

export default function PhotoBatchInput(props: ArrayOfObjectsInputProps) {
  const client = useClient({apiVersion})
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState(createInitialPhotoUploadProgress())
  const [failures, setFailures] = useState<PhotoBatchFailure[]>([])
  const [busy, setBusy] = useState(false)

  async function uploadPhotos(files: File[]) {
    if (busy || props.readOnly || files.length === 0) return

    setBusy(true)
    setFailures([])
    setProgress(createInitialPhotoUploadProgress())

    try {
      const existing = await fetchExistingPhotos(client)
      const items = photoItemsFromFileList(files, false)

      const result = await runPhotoBatchUpload({
        client,
        items,
        existing,
        patchDocument: false,
        onGalleryItems: (batch: PhotoGalleryImageItem[]) => {
          props.onChange(
            PatchEvent.from([
              setIfMissing([]),
              insert(
                batch.map((item) => ({
                  _type: 'image' as const,
                  _key: item._key,
                  asset: item.asset,
                  ...(item.location ? {location: item.location} : {}),
                })),
                'after',
                [-1],
              ),
            ]),
          )
        },
        onProgress: setProgress,
      })

      setFailures(result.failures)
    } finally {
      setBusy(false)
    }
  }

  const savings =
    progress.originalBytes > 0
      ? formatCompressionSummary(progress.originalBytes, progress.outputBytes)
      : null

  return (
    <>
      {!props.readOnly && (
        <div className="mb-3">
          <input
            ref={input}
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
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
          {busy && progress.message ? (
            <p className="mt-2 text-sm" role="status">
              {progress.message}
            </p>
          ) : null}
          {!busy && progress.phase === 'done' && progress.message ? (
            <p className="mt-2 text-sm" role="status">
              {progress.message}
              {savings ? ` · ${savings}` : ''}
            </p>
          ) : null}
          {failures.length > 0 && (
            <p className="mt-2 text-sm" role="alert">
              Could not upload {failures.map((row) => row.item.baseName).join(', ')}. Try selecting those files again.
            </p>
          )}
        </div>
      )}
      {props.renderDefault(props)}
    </>
  )
}