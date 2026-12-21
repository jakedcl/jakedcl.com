'use client'

import {useCallback, useRef, useState} from 'react'
import {LaunchIcon} from '@sanity/icons/Launch'
import {Box, Button, Card, Flex, Heading, Stack, Text} from '@sanity/ui'
import {useClient} from 'sanity'
import {IntentLink} from 'sanity/router'

import {apiVersion} from '@/sanity/env'
import {formatCompressionSummary} from '@/sanity/lib/formatBytes'
import {
  collectPhotosFromDataTransfer,
  photoItemsFromFileList,
  type PhotoIngestItem,
} from '@/sanity/lib/photoFileCollect'
import {
  createInitialPhotoUploadProgress,
  fetchExistingPhotoFilenames,
  runPhotoBatchUpload,
  type PhotoBatchFailure,
  type PhotoUploadProgress,
} from '@/sanity/lib/photoBatchUpload'

type BulkPhotoUploaderProps = {
  onUploadsFinished?: () => void
}

export function BulkPhotoUploader({onUploadsFinished}: BulkPhotoUploaderProps) {
  const client = useClient({apiVersion})
  const [dragging, setDragging] = useState(false)
  const [running, setRunning] = useState(false)
  const [folderPickerSupported] = useState(
    () => typeof document !== 'undefined' && 'webkitdirectory' in document.createElement('input'),
  )
  const [progress, setProgress] = useState<PhotoUploadProgress>(createInitialPhotoUploadProgress)
  const [failures, setFailures] = useState<PhotoBatchFailure[]>([])
  const [queued, setQueued] = useState<PhotoIngestItem[]>([])
  const filePicker = useRef<HTMLInputElement>(null)
  const folderPicker = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const startUpload = useCallback(
    async (items: PhotoIngestItem[]) => {
      if (running || items.length === 0) return
      setRunning(true)
      setFailures([])
      setQueued(items)
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const existingFilenames = await fetchExistingPhotoFilenames(client)
        const result = await runPhotoBatchUpload({
          client,
          items,
          existingFilenames,
          onProgress: setProgress,
          signal: controller.signal,
        })
        setFailures(result.failures)
        if (result.progress.uploaded > 0) onUploadsFinished?.()
      } finally {
        setRunning(false)
      }
    },
    [client, onUploadsFinished, running],
  )

  const ingest = useCallback(
    (items: PhotoIngestItem[]) => {
      if (items.length === 0) return
      void startUpload(items)
    },
    [startUpload],
  )

  const retryFailed = useCallback(() => {
    if (failures.length === 0 || queued.length === 0) return
    const failedNames = new Set(failures.map((row) => row.baseName))
    const retryItems = queued.filter((item) => failedNames.has(item.baseName))
    void startUpload(retryItems)
  }, [failures, queued, startUpload])

  const savings =
    progress.originalBytes > 0
      ? formatCompressionSummary(progress.originalBytes, progress.outputBytes)
      : null

  const uploadRatio =
    progress.total > 0 ? Math.round(((progress.uploaded + progress.skippedDuplicates) / progress.total) * 100) : 0

  return (
    <Stack gap={3}>
      <Heading as="h2" size={1}>
        Bulk photo uploader
      </Heading>
      <Text size={1} muted>
        Drop a folder or hundreds of photos. Images compress in your browser before upload so GPS stays on the map.
      </Text>
      <Card
        padding={5}
        radius={3}
        tone={dragging ? 'primary' : 'default'}
        border
        style={{borderStyle: 'dashed', textAlign: 'center'}}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void collectPhotosFromDataTransfer(event.dataTransfer).then(ingest)
        }}
      >
        <Stack gap={3}>
          <Text size={2} weight="medium">
            {dragging ? 'Drop photos to upload' : 'Drop photos or an entire folder here'}
          </Text>
          <Flex justify="center" gap={2} wrap="wrap">
            <Button text="Choose photos" tone="primary" disabled={running} onClick={() => filePicker.current?.click()} />
            {folderPickerSupported ? (
              <Button
                text="Choose folder"
                mode="ghost"
                disabled={running}
                onClick={() => folderPicker.current?.click()}
              />
            ) : null}
          </Flex>
          <Text size={1} muted>
            JPG, PNG, WebP, HEIC · .DS_Store and other junk files are ignored
          </Text>
        </Stack>
        <input
          ref={filePicker}
          type="file"
          hidden
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
          onChange={(event) => {
            const files = event.currentTarget.files
            if (files?.length) ingest(photoItemsFromFileList(files, false))
            event.currentTarget.value = ''
          }}
        />
        <input
          ref={folderPicker}
          type="file"
          hidden
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
          {...({webkitdirectory: '', directory: ''} as React.InputHTMLAttributes<HTMLInputElement>)}
          onChange={(event) => {
            const files = event.currentTarget.files
            if (files?.length) ingest(photoItemsFromFileList(files, true))
            event.currentTarget.value = ''
          }}
        />
      </Card>

      {running || progress.phase === 'done' ? (
        <Card border radius={3} padding={3}>
          <Stack gap={3}>
            {running ? (
              <Box
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadRatio}
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: 'var(--card-border-color)',
                  overflow: 'hidden',
                }}
              >
                <Box
                  style={{
                    width: `${uploadRatio}%`,
                    height: '100%',
                    background: 'var(--card-accent-fg-color)',
                    transition: 'width 200ms ease',
                  }}
                />
              </Box>
            ) : null}
            {progress.message ? (
              <Text size={1} role="status">
                {progress.message}
              </Text>
            ) : null}
            {savings && progress.compressed > 0 ? (
              <Text size={1} muted>
                Compression: {savings}
              </Text>
            ) : null}
            <Flex gap={2} wrap="wrap">
              {failures.length > 0 && !running ? (
                <Button text="Retry failed" mode="ghost" tone="critical" onClick={retryFailed} />
              ) : null}
              {progress.uploaded > 0 && !running ? (
                <Button
                  as={IntentLink}
                  intent="edit"
                  params={{id: 'photosPage', type: 'photosPage'}}
                  text="Open Photos"
                  iconRight={LaunchIcon}
                />
              ) : null}
            </Flex>
            {failures.length > 0 ? (
              <Text size={1} role="alert" style={{color: 'var(--card-badge-critical-fg-color)'}}>
                Could not upload: {failures.map((row) => row.baseName).join(', ')}
              </Text>
            ) : null}
          </Stack>
        </Card>
      ) : null}
    </Stack>
  )
}