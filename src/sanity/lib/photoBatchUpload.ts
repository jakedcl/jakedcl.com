import type {SanityClient} from 'sanity'

import {normalizePhotoDedupeKey, type PhotoIngestItem} from '@/sanity/lib/photoFileCollect'
import {prepareCompressedPhotoUpload} from '@/sanity/lib/photoCompression'
import {runPool} from '@/sanity/lib/runPool'

export const PHOTO_UPLOAD_CONCURRENCY = 4
export const PHOTOS_PAGE_ID = 'photosPage'
export const PHOTO_PATCH_BATCH_SIZE = 8

const EXISTING_FILENAMES_QUERY = `*[_id == $id][0]{
  "names": photos[defined(asset)]{
    "base": coalesce(asset->originalFilename, asset->metadata._filename)
  }.base
}`

export type PhotoGalleryImageItem = {
  _type: 'image'
  _key: string
  asset: {_type: 'reference'; _ref: string}
  location?: {_type: 'geopoint'; lat: number; lng: number}
}

export type PhotoUploadProgress = {
  phase: 'idle' | 'running' | 'done'
  total: number
  compressed: number
  uploaded: number
  skippedDuplicates: number
  failed: number
  originalBytes: number
  outputBytes: number
  message: string
}

export function createInitialPhotoUploadProgress(): PhotoUploadProgress {
  return {
    phase: 'idle',
    total: 0,
    compressed: 0,
    uploaded: 0,
    skippedDuplicates: 0,
    failed: 0,
    originalBytes: 0,
    outputBytes: 0,
    message: '',
  }
}

/** Serialized patch chain so concurrent uploads never race on the photos array. */
export class PhotoPatchQueue {
  private tail = Promise.resolve()

  enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.tail.then(task)
    this.tail = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }
}

export function buildExistingFilenameSet(names: Array<string | null | undefined>): Set<string> {
  const set = new Set<string>()
  for (const name of names) {
    if (!name) continue
    set.add(normalizePhotoDedupeKey(name))
  }
  return set
}

export async function fetchExistingPhotoFilenames(client: SanityClient, documentId = PHOTOS_PAGE_ID): Promise<Set<string>> {
  const result = await client.fetch<{names?: Array<{base?: string | null} | string | null>}>(EXISTING_FILENAMES_QUERY, {
    id: documentId,
  })
  const raw = result?.names ?? []
  const flat = raw.map((entry) => (typeof entry === 'string' ? entry : entry?.base))
  return buildExistingFilenameSet(flat)
}

async function appendPhotoItems(client: SanityClient, items: PhotoGalleryImageItem[]): Promise<void> {
  if (items.length === 0) return
  await client
    .patch(PHOTOS_PAGE_ID)
    .setIfMissing({photos: []})
    .insert('after', 'photos[-1]', items)
    .commit({autoGenerateArrayKeys: false})
}

export type RunPhotoBatchUploadOptions = {
  client: SanityClient
  items: PhotoIngestItem[]
  existingFilenames?: Set<string>
  concurrency?: number
  patchBatchSize?: number
  /** When false, skips Sanity document patches (use `onGalleryItems` for in-form uploads). */
  patchDocument?: boolean
  onGalleryItems?: (items: PhotoGalleryImageItem[]) => void | Promise<void>
  onProgress?: (progress: PhotoUploadProgress) => void
  signal?: AbortSignal
}

export type PhotoBatchFailure = {baseName: string; message: string}

export type PhotoBatchUploadResult = {
  progress: PhotoUploadProgress
  failures: PhotoBatchFailure[]
}

export async function runPhotoBatchUpload(options: RunPhotoBatchUploadOptions): Promise<PhotoBatchUploadResult> {
  const {
    client,
    items,
    existingFilenames = new Set<string>(),
    concurrency = PHOTO_UPLOAD_CONCURRENCY,
    patchBatchSize = PHOTO_PATCH_BATCH_SIZE,
    patchDocument = true,
    onGalleryItems,
    onProgress,
    signal,
  } = options

  const failures: PhotoBatchFailure[] = []
  const progress: PhotoUploadProgress = {
    ...createInitialPhotoUploadProgress(),
    phase: 'running',
    total: items.length,
    message: items.length ? `Preparing ${items.length} photos…` : '',
  }
  const report = () => onProgress?.({...progress})

  const seen = new Set(existingFilenames)
  const patchQueue = new PhotoPatchQueue()
  const pendingPatch: PhotoGalleryImageItem[] = []

  const flushPatch = async () => {
    const batch = pendingPatch.splice(0, pendingPatch.length)
    if (batch.length === 0) return
    if (onGalleryItems) {
      await onGalleryItems(batch)
    }
    if (patchDocument) {
      await patchQueue.enqueue(() => appendPhotoItems(client, batch))
    }
  }

  const uploadOne = async (item: PhotoIngestItem) => {
    if (signal?.aborted) return
    const key = normalizePhotoDedupeKey(item.baseName)
    if (seen.has(key)) {
      progress.skippedDuplicates += 1
      report()
      return
    }

    try {
      const prepared = await prepareCompressedPhotoUpload(item.file, item.baseName)
      progress.compressed += 1
      progress.originalBytes += prepared.originalBytes
      progress.outputBytes += prepared.outputBytes
      progress.message = `Compressed & uploaded ${progress.uploaded} of ${progress.total}…`
      report()

      const asset = await client.assets.upload('image', prepared.upload, {
        filename: prepared.upload.name,
        extract: ['blurhash', 'thumbhash', 'lqip', 'palette', 'location'],
      })

      const galleryItem: PhotoGalleryImageItem = {
        _type: 'image',
        _key: crypto.randomUUID(),
        asset: {_type: 'reference', _ref: asset._id},
        ...(prepared.location ? {location: {_type: 'geopoint', ...prepared.location}} : {}),
      }

      pendingPatch.push(galleryItem)
      seen.add(key)
      progress.uploaded += 1
      progress.message = `Compressed & uploaded ${progress.uploaded} of ${progress.total}…`
      report()

      if (pendingPatch.length >= patchBatchSize) {
        await flushPatch()
      }
    } catch (error) {
      progress.failed += 1
      failures.push({
        baseName: item.baseName,
        message: error instanceof Error ? error.message : 'Upload failed',
      })
      report()
    }
  }

  report()
  await runPool(items, concurrency, uploadOne)
  await flushPatch()

  progress.phase = 'done'
  progress.message =
    progress.uploaded > 0
      ? `Added ${progress.uploaded} of ${progress.total} photos${progress.skippedDuplicates ? ` (${progress.skippedDuplicates} duplicates skipped)` : ''}. Open Photos to review and publish.`
      : progress.skippedDuplicates > 0
        ? `Skipped ${progress.skippedDuplicates} duplicate${progress.skippedDuplicates === 1 ? '' : 's'}.`
        : failures.length
          ? 'No photos were uploaded.'
          : ''
  report()

  return {progress, failures}
}