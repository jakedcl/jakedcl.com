import type {SanityClient} from 'sanity'

import type {PhotoIngestItem} from '@/sanity/lib/photoFileCollect'
import {prepareCompressedPhotoUpload} from '@/sanity/lib/photoCompression'
import {runPool} from '@/sanity/lib/runPool'

export const PHOTO_UPLOAD_CONCURRENCY = 4
export const PHOTOS_PAGE_ID = 'photosPage'
export const PHOTO_PATCH_BATCH_SIZE = 8
/** Waits between tries, about a minute in total. `@sanity/client` never retries uploads or patches itself. */
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000]
/** Sanity cuts uploads off at 5 minutes; without this a stalled connection would hang forever. */
const UPLOAD_TIMEOUT_MS = 5 * 60_000

/** `source.name` on assets whose `source.id` is the SHA-256 of the original file. */
export const PHOTO_HASH_SOURCE_NAME = 'original-sha256'

const EXISTING_PHOTOS_QUERY = `*[_id in [$id, "drafts." + $id]].photos[defined(asset)]{
  "assetId": asset._ref,
  "sourceName": asset->source.name,
  "sourceId": asset->source.id
}`

/** Photos already in the gallery, by content. Filenames repeat across cameras, so they are not used. */
export type ExistingPhotos = {
  /** Hashes of the original files. Missing for photos uploaded before hashes were stored. */
  hashes: ReadonlySet<string>
  assetIds: ReadonlySet<string>
}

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

/** SHA-256 of the untouched file: stable across browsers, unlike the compressed copy. */
export async function hashPhotoFile(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function fetchExistingPhotos(client: SanityClient, documentId = PHOTOS_PAGE_ID): Promise<ExistingPhotos> {
  const rows = await client.fetch<
    Array<{assetId?: string | null; sourceName?: string | null; sourceId?: string | null} | null> | null
  >(EXISTING_PHOTOS_QUERY, {id: documentId}, {perspective: 'raw'})
  const hashes = new Set<string>()
  const assetIds = new Set<string>()
  for (const row of rows ?? []) {
    if (row?.assetId) assetIds.add(row.assetId)
    if (row?.sourceId && row.sourceName === PHOTO_HASH_SOURCE_NAME) hashes.add(row.sourceId)
  }
  return {hashes, assetIds}
}

/** True for rate limits, server errors and lost connections. Other 4xx answers will not change. */
function isTemporaryError(error: unknown): boolean {
  const status = (error as {statusCode?: unknown} | null)?.statusCode
  return typeof status !== 'number' || status === 429 || status >= 500
}

async function withRetry<T>(task: () => Promise<T>, delays: readonly number[]): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= delays.length || !isTemporaryError(error)) throw error
      const wait = delays[attempt]! * (1 + Math.random() / 4)
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
  }
}

/** Safe to send twice: a save whose answer got lost is removed by key before it is added again. */
async function appendPhotoItems(client: SanityClient, items: PhotoGalleryImageItem[]): Promise<void> {
  await client
    .transaction()
    .patch(PHOTOS_PAGE_ID, (patch) =>
      patch.setIfMissing({photos: []}).unset(items.map((item) => `photos[_key=="${item._key}"]`)),
    )
    .patch(PHOTOS_PAGE_ID, (patch) => patch.insert('after', 'photos[-1]', items))
    .commit({autoGenerateArrayKeys: false})
}

/** An unpublished Photos draft would replace the uploaded photos as soon as it is published. */
export async function hasPhotosDraft(client: SanityClient): Promise<boolean> {
  return client.fetch<boolean>('defined(*[_id == "drafts." + $id][0]._id)', {id: PHOTOS_PAGE_ID}, {perspective: 'raw'})
}

export type RunPhotoBatchUploadOptions = {
  client: SanityClient
  items: PhotoIngestItem[]
  existing?: ExistingPhotos
  concurrency?: number
  patchBatchSize?: number
  /** When false, skips Sanity document patches (use `onGalleryItems` for in-form uploads). */
  patchDocument?: boolean
  onGalleryItems?: (items: PhotoGalleryImageItem[]) => void | Promise<void>
  onProgress?: (progress: PhotoUploadProgress) => void
  retryDelaysMs?: readonly number[]
  signal?: AbortSignal
}

export type PhotoBatchFailure = {item: PhotoIngestItem; message: string}

export type PhotoBatchUploadResult = {
  progress: PhotoUploadProgress
  failures: PhotoBatchFailure[]
}

export async function runPhotoBatchUpload(options: RunPhotoBatchUploadOptions): Promise<PhotoBatchUploadResult> {
  const {
    client,
    items,
    existing,
    concurrency = PHOTO_UPLOAD_CONCURRENCY,
    patchBatchSize = PHOTO_PATCH_BATCH_SIZE,
    patchDocument = true,
    onGalleryItems,
    onProgress,
    retryDelaysMs = RETRY_DELAYS_MS,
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

  const seenHashes = new Set(existing?.hashes)
  const seenAssetIds = new Set(existing?.assetIds)
  const patchQueue = new PhotoPatchQueue()
  const pendingPatch: Array<{item: PhotoIngestItem; hash: string; galleryItem: PhotoGalleryImageItem}> = []

  const flushPatch = async () => {
    const batch = pendingPatch.splice(0, pendingPatch.length)
    if (batch.length === 0) return
    const galleryItems = batch.map((row) => row.galleryItem)
    try {
      if (onGalleryItems) {
        await onGalleryItems(galleryItems)
      }
      if (patchDocument) {
        await patchQueue.enqueue(() => withRetry(() => appendPhotoItems(client, galleryItems), retryDelaysMs))
      }
      // Counted once saved, so the total never includes a photo the gallery does not have.
      progress.uploaded += batch.length
      progress.message = `Uploaded ${progress.uploaded} of ${progress.total}…`
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save to the gallery'
      for (const {item, hash, galleryItem} of batch) {
        seenHashes.delete(hash)
        seenAssetIds.delete(galleryItem.asset._ref)
        failures.push({item, message})
      }
      progress.failed += batch.length
    }
    report()
  }

  const uploadOne = async (item: PhotoIngestItem) => {
    if (signal?.aborted) return
    let claimedHash: string | undefined

    try {
      const hash = await hashPhotoFile(item.file)
      if (seenHashes.has(hash)) {
        progress.skippedDuplicates += 1
        report()
        return
      }
      // Claim before the next await so an identical file in another lane is skipped.
      seenHashes.add(hash)
      claimedHash = hash

      const prepared = await prepareCompressedPhotoUpload(item.file, item.baseName)
      progress.compressed += 1
      progress.originalBytes += prepared.originalBytes
      progress.outputBytes += prepared.outputBytes
      report()

      const asset = await withRetry(
        () =>
          client.assets.upload('image', prepared.upload, {
            filename: prepared.upload.name,
            extract: ['blurhash', 'thumbhash', 'lqip', 'palette', 'location'],
            source: {id: hash, name: PHOTO_HASH_SOURCE_NAME},
            timeout: UPLOAD_TIMEOUT_MS,
          }),
        retryDelaysMs,
      )

      // Sanity returns the same asset for the same bytes, which catches photos stored without a hash.
      if (seenAssetIds.has(asset._id)) {
        progress.skippedDuplicates += 1
        report()
        return
      }
      seenAssetIds.add(asset._id)

      const galleryItem: PhotoGalleryImageItem = {
        _type: 'image',
        _key: crypto.randomUUID(),
        asset: {_type: 'reference', _ref: asset._id},
        ...(prepared.location ? {location: {_type: 'geopoint', ...prepared.location}} : {}),
      }

      pendingPatch.push({item, hash, galleryItem})
      if (pendingPatch.length >= patchBatchSize) {
        await flushPatch()
      }
    } catch (error) {
      if (claimedHash) seenHashes.delete(claimedHash)
      progress.failed += 1
      failures.push({
        item,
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
      ? `Added ${progress.uploaded} of ${progress.total} photos${progress.skippedDuplicates ? ` (${progress.skippedDuplicates} duplicates skipped)` : ''}. They show on the live site within about a minute.`
      : progress.skippedDuplicates > 0
        ? `Skipped ${progress.skippedDuplicates} duplicate${progress.skippedDuplicates === 1 ? '' : 's'}.`
        : failures.length
          ? 'No photos were uploaded.'
          : ''
  report()

  return {progress, failures}
}