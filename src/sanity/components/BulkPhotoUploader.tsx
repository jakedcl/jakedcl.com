'use client'

import {useCallback, useEffect, useRef, useState} from 'react'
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
  fetchExistingPhotos,
  hasPhotosDraft,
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
  const [problem, setProblem] = useState('')
  const filePicker = useRef<HTMLInputElement>(null)
  const folderPicker = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!running) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])

  const startUpload = useCallback(
    async (items: PhotoIngestItem[]) => {
      if (running || items.length === 0) return
      setRunning(true)
      setProblem('')
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        if (await hasPhotosDraft(client)) {
          setProblem('Photos has unpublished changes. Publish or discard them first, then upload again.')
          return
        }
        const existing = await fetchExistingPhotos(client)
        const result = await runPhotoBatchUpload({
          client,
          items,
          existing,
          onProgress: setProgress,
          signal: controller.signal,
        })
        setFailures(result.failures)
        if (result.progress.uploaded > 0) onUploadsFinished?.()
      } catch {
        setProblem('Could not reach the gallery, so nothing was uploaded. Check your connection and try again.')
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
    void startUpload(failures.map((row) => row.item))
  }, [failures, startUpload])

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
        Stay on this page and don’t edit Photos until it finishes.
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

      {problem ? (
        <Text size={1} role="alert" style={{color: 'var(--card-badge-critical-fg-color)'}}>
          {problem}
        </Text>
      ) : null}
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
            {failures.length > 0 && !running ? (
              <Text size={1} role="alert" style={{color: 'var(--card-badge-critical-fg-color)'}}>
                Could not upload {failures.length} photo{failures.length === 1 ? '' : 's'}:{' '}
                {failures.slice(0, 10).map((row) => row.item.baseName).join(', ')}
                {failures.length > 10 ? ` and ${failures.length - 10} more` : ''}. Reason: {failures[0]!.message}
              </Text>
            ) : null}
          </Stack>
        </Card>
      ) : null}
    </Stack>
  )
}