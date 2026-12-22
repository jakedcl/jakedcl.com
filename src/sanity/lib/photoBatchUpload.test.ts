import type {SanityClient} from 'sanity'
import {beforeEach, describe, expect, it, vi} from 'vitest'

import {fetchExistingPhotos, hashPhotoFile, PHOTO_HASH_SOURCE_NAME, runPhotoBatchUpload} from './photoBatchUpload'
import type {PhotoIngestItem} from './photoFileCollect'

// Canvas compression needs a browser; pass the file through instead.
vi.mock('./photoCompression', () => ({
  prepareCompressedPhotoUpload: async (file: File, sourceBaseName: string) => ({
    upload: file,
    originalBytes: file.size,
    outputBytes: file.size,
    sourceBaseName,
  }),
}))

type Asset = {_id: string; source?: {id: string; name: string}}
type Photo = {_key?: string; asset: {_ref: string}}

/** In-memory Sanity: assets are addressed by content, the gallery is one published array. */
function fakeSanity() {
  const assets = new Map<string, Asset>()
  const gallery: Photo[] = []
  /** One entry per save: 'ok', an error that saved nothing, or 'lost answer' (saved, then the connection dropped). */
  const saves: Array<'ok' | 'lost answer' | Error> = []
  const failNext = new Set<string>()
  const upload = vi.fn(async (_type: string, file: File, options: {source?: Asset['source']}) => {
    const content = await file.text()
    await new Promise((resolve) => setTimeout(resolve, 1))
    if (failNext.delete(content)) throw new Error('Network down')
    const _id = `image-${content}`
    if (!assets.has(_id)) assets.set(_id, {_id, source: options.source})
    return assets.get(_id)!
  })
  const fetch = vi.fn(async () =>
    gallery.map(({asset}) => {
      const source = assets.get(asset._ref)?.source
      return {assetId: asset._ref, sourceName: source?.name ?? null, sourceId: source?.id ?? null}
    }),
  )
  const transaction = () => {
    const steps: Array<() => void> = []
    const patch = {
      setIfMissing: () => patch,
      unset: (paths: string[]) => {
        steps.push(() => {
          const kept = gallery.filter((row) => !paths.includes(`photos[_key=="${row._key}"]`))
          gallery.splice(0, gallery.length, ...kept)
        })
        return patch
      },
      insert: (_at: string, _path: string, items: Photo[]) => {
        steps.push(() => gallery.push(...items))
        return patch
      },
    }
    const chain = {
      patch: (_id: string, build: (value: typeof patch) => unknown) => {
        build(patch)
        return chain
      },
      commit: async () => {
        const result = saves.shift() ?? 'ok'
        if (result instanceof Error) throw result
        steps.forEach((step) => step())
        if (result === 'lost answer') throw new Error('Failed to fetch')
      },
    }
    return chain
  }
  const client = {assets: {upload}, fetch, transaction} as unknown as SanityClient
  return {client, assets, gallery, failNext, saves, upload, fetch}
}

const httpError = (statusCode: number) => Object.assign(new Error(`HTTP ${statusCode}`), {statusCode})

function photo(baseName: string, content: string): PhotoIngestItem {
  return {file: new File([content], baseName, {type: 'image/jpeg'}), baseName, fromContainer: true}
}

describe('runPhotoBatchUpload', () => {
  let sanity: ReturnType<typeof fakeSanity>
  beforeEach(() => {
    sanity = fakeSanity()
  })
  const run = async (items: PhotoIngestItem[], retryDelaysMs: number[] = []) =>
    runPhotoBatchUpload({
      client: sanity.client,
      items,
      existing: await fetchExistingPhotos(sanity.client),
      retryDelaysMs,
    })
  const photos = (count: number) => Array.from({length: count}, (_, i) => photo(`IMG_${i}.jpg`, `photo ${i}`))

  it('uploads different photos that share a filename', async () => {
    const {progress} = await run([photo('IMG_0001.HEIC', 'beach'), photo('IMG_0001.HEIC', 'mountain')])
    expect(progress).toMatchObject({uploaded: 2, skippedDuplicates: 0, failed: 0})
    expect(sanity.gallery).toHaveLength(2)
  })

  it('adds nothing when the same batch runs again', async () => {
    const batch = Array.from({length: 20}, (_, i) => photo(`IMG_${i}.HEIC`, `photo ${i}`))
    await run(batch)
    const {progress} = await run(batch)
    expect(progress).toMatchObject({uploaded: 0, skippedDuplicates: 20, failed: 0})
    expect(sanity.gallery).toHaveLength(20)
    expect(sanity.upload).toHaveBeenCalledTimes(20)
  })

  it('uploads identical files in one batch once, whatever they are called', async () => {
    const {progress} = await run([photo('a.jpg', 'same'), photo('b.jpg', 'same'), photo('c.jpg', 'same')])
    expect(progress).toMatchObject({uploaded: 1, skippedDuplicates: 2})
    expect(sanity.upload).toHaveBeenCalledTimes(1)
  })

  it('stores the hash of the original file on the asset', async () => {
    const item = photo('a.jpg', 'original')
    await run([item])
    expect(sanity.upload.mock.calls[0]![2].source).toEqual({
      id: await hashPhotoFile(item.file),
      name: PHOTO_HASH_SOURCE_NAME,
    })
  })

  it('skips an older gallery photo that has no hash when Sanity returns its asset', async () => {
    sanity.assets.set('image-old', {_id: 'image-old'})
    sanity.gallery.push({asset: {_ref: 'image-old'}})
    const {progress} = await run([photo('old.jpg', 'old')])
    expect(progress).toMatchObject({uploaded: 0, skippedDuplicates: 1})
    expect(sanity.gallery).toHaveLength(1)
  })

  it('retries only the failed photo when filenames are shared', async () => {
    sanity.failNext.add('mountain')
    const first = await run([photo('IMG_0001.HEIC', 'beach'), photo('IMG_0001.HEIC', 'mountain')])
    expect(first.failures).toHaveLength(1)
    const retry = await run(first.failures.map((row) => row.item))
    expect(retry.progress).toMatchObject({total: 1, uploaded: 1, skippedDuplicates: 0, failed: 0})
    expect(sanity.gallery.map((row) => row.asset._ref)).toEqual(['image-beach', 'image-mountain'])
  })

  it('releases the hash when an upload fails', async () => {
    sanity.failNext.add('same')
    // One lane, so the second copy starts after the first has failed.
    const {progress} = await runPhotoBatchUpload({
      client: sanity.client,
      items: [photo('a.jpg', 'same'), photo('b.jpg', 'same')],
      concurrency: 1,
      retryDelaysMs: [],
    })
    expect(progress).toMatchObject({uploaded: 1, failed: 1, skippedDuplicates: 0})
  })

  it('tries again after a rate limit, a server error, or a lost connection', async () => {
    for (const error of [httpError(429), httpError(503), new Error('XHR upload network error')]) {
      sanity.upload.mockRejectedValueOnce(error)
    }
    sanity.saves.push(httpError(429), httpError(502))
    const {progress} = await run(photos(20), [0, 0, 0])
    expect(progress).toMatchObject({uploaded: 20, failed: 0})
    expect(sanity.gallery).toHaveLength(20)
  })

  it('does not repeat an upload Sanity refuses', async () => {
    sanity.upload.mockRejectedValue(httpError(402))
    const {progress, failures} = await run(photos(1), [0, 0, 0])
    expect(progress).toMatchObject({uploaded: 0, failed: 1})
    expect(failures[0]!.message).toBe('HTTP 402')
    expect(sanity.upload).toHaveBeenCalledTimes(1)
  })

  it('saves a batch once when only the answer was lost', async () => {
    sanity.saves.push('lost answer')
    const {progress} = await run(photos(8), [0])
    expect(progress).toMatchObject({uploaded: 8, failed: 0})
    expect(sanity.gallery).toHaveLength(8)
  })

  it('reports every photo of a batch that could not be saved, and Retry adds them', async () => {
    // The second save is the last, half-full batch.
    sanity.saves.push('ok', httpError(503))
    const first = await run(photos(12))
    expect(first.progress).toMatchObject({phase: 'done', uploaded: 8, failed: 4})
    expect(first.failures).toHaveLength(4)
    expect(sanity.gallery).toHaveLength(8)

    const retry = await run(first.failures.map((row) => row.item))
    expect(retry.progress).toMatchObject({uploaded: 4, failed: 0, skippedDuplicates: 0})
    expect(sanity.gallery).toHaveLength(12)
  })
})

describe('fetchExistingPhotos', () => {
  it('reads published and draft photos and ignores sources that are not hashes', async () => {
    const fetch = vi.fn(async () => [
      {assetId: 'image-1', sourceName: PHOTO_HASH_SOURCE_NAME, sourceId: 'abc'},
      {assetId: 'image-2', sourceName: 'unsplash', sourceId: 'xyz'},
      {assetId: 'image-3', sourceName: null, sourceId: null},
    ])
    const existing = await fetchExistingPhotos({fetch} as unknown as SanityClient)
    expect([...existing.hashes]).toEqual(['abc'])
    expect([...existing.assetIds]).toEqual(['image-1', 'image-2', 'image-3'])
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('"drafts." + $id'), {id: 'photosPage'}, {
      perspective: 'raw',
    })
  })
})
