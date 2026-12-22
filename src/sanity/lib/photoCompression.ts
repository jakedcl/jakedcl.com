import {photoLocationFrom, type PhotoLocation} from '@/lib/photoLocation'

export const PHOTO_MAX_DIMENSION = 2000
export const PHOTO_WEBP_QUALITY = 0.8
export const PHOTO_JPEG_FALLBACK_QUALITY = 0.82
/** JPEGs this light that already fit PHOTO_MAX_DIMENSION keep their pixels instead of being compressed twice. */
export const PHOTO_KEEP_JPEG_MAX_BYTES = 1_000_000

export type PreparedPhotoUpload = {
  upload: File
  location?: PhotoLocation
  originalBytes: number
  outputBytes: number
  /** Basename from the source file, before extension changes. */
  sourceBaseName: string
}

/** Scales so the longest edge is at most `max`, preserving aspect ratio. */
export function scaleToMaxDimension(
  width: number,
  height: number,
  max: number = PHOTO_MAX_DIMENSION,
): {width: number; height: number} {
  const longest = Math.max(width, height)
  if (!Number.isFinite(longest) || longest <= 0) return {width, height}
  if (longest <= max) return {width, height}
  const scale = max / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function isHeicFile(file: {name: string; type: string}): boolean {
  return /\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf](?:-sequence)?$/i.test(file.type)
}

async function extractGps(file: Blob): Promise<PhotoLocation | undefined> {
  const {default: exifr} = await import('exifr')
  const coords = await exifr.gps(file).catch(() => undefined)
  return photoLocationFrom(coords?.latitude, coords?.longitude)
}

/**
 * Drops EXIF, XMP, comments and embedded extra pictures without touching the pixels, so
 * GPS and camera data stay out of the public file, as they do after compression.
 * Keeps the color profile. Returns null when the bytes are not a plain JPEG.
 */
export function stripJpegMetadata(bytes: Uint8Array<ArrayBuffer>): Blob | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  const parts = [bytes.subarray(0, 2)]
  let at = 2
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) return null
    const marker = bytes[at + 1]!
    if (marker === 0xff) {
      at += 1
      continue
    }
    if (marker === 0xd9) {
      parts.push(bytes.subarray(at, at + 2))
      return new Blob(parts, {type: 'image/jpeg'})
    }
    if (at + 3 >= bytes.length) return null
    let end = at + 2 + ((bytes[at + 2]! << 8) | bytes[at + 3]!)
    if (marker === 0xda) {
      // Image data runs until the next marker that is not an escaped 0xFF or a restart.
      while (
        end + 1 < bytes.length &&
        !(bytes[end] === 0xff && bytes[end + 1] !== 0 && !(bytes[end + 1]! >= 0xd0 && bytes[end + 1]! <= 0xd7))
      ) {
        end += 1
      }
    }
    const isApp = marker >= 0xe0 && marker <= 0xef
    const isIcc = marker === 0xe2 && String.fromCharCode(...bytes.subarray(at + 4, at + 15)) === 'ICC_PROFILE'
    const keep = isApp ? marker === 0xe0 || marker === 0xee || isIcc : marker !== 0xfe
    if (keep) parts.push(bytes.subarray(at, end))
    at = end
  }
  return null
}

/** The JPEG with its original pixels, or null when it has to be compressed (too big, or rotated by EXIF). */
async function keepSmallJpeg(file: File, bitmap: ImageBitmap): Promise<Blob | null> {
  if (file.type !== 'image/jpeg' || file.size > PHOTO_KEEP_JPEG_MAX_BYTES) return null
  if (Math.max(bitmap.width, bitmap.height) > PHOTO_MAX_DIMENSION) return null
  const {default: exifr} = await import('exifr')
  const orientation = await exifr.orientation(file).catch(() => undefined)
  if (orientation && orientation !== 1) return null
  return stripJpegMetadata(new Uint8Array(await file.arrayBuffer()))
}

async function decodeToBitmap(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, {imageOrientation: 'from-image'})
}

async function canvasBlob(
  bitmap: ImageBitmap,
  type: 'image/webp' | 'image/jpeg',
  quality: number,
): Promise<Blob | null> {
  const {width, height} = scaleToMaxDimension(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(bitmap, 0, 0, width, height)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality)
  })
}

function nextFilename(baseName: string, ext: 'webp' | 'jpg'): string {
  return baseName.replace(/\.[^.]+$/, '') + `.${ext}`
}

/**
 * Reads GPS from the original bytes, then compresses in-browser for upload.
 * The uploaded copy has no EXIF, so GPS must be extracted first. Small JPEGs keep their pixels.
 */
export async function prepareCompressedPhotoUpload(
  file: File,
  sourceBaseName: string,
): Promise<PreparedPhotoUpload> {
  const originalBytes = file.size
  const location = await extractGps(file)
  const fromHeic = isHeicFile(file)

  let decodeSource: Blob = file
  if (fromHeic) {
    const [{heicTo}] = await Promise.all([import('heic-to/next')])
    decodeSource = await heicTo({blob: file, type: 'image/jpeg', quality: 0.94})
  }

  const bitmap = await decodeToBitmap(decodeSource)
  try {
    const kept = await keepSmallJpeg(file, bitmap)
    if (kept) {
      const upload = new File([kept], nextFilename(sourceBaseName, 'jpg'), {type: 'image/jpeg'})
      return {upload, location, originalBytes, outputBytes: upload.size, sourceBaseName}
    }

    const blob =
      (await canvasBlob(bitmap, 'image/webp', PHOTO_WEBP_QUALITY)) ??
      (await canvasBlob(bitmap, 'image/jpeg', PHOTO_JPEG_FALLBACK_QUALITY))

    if (!blob) {
      return {upload: file, location, originalBytes, outputBytes: file.size, sourceBaseName}
    }

    const useCompressed = fromHeic || blob.size < originalBytes
    if (!useCompressed) {
      return {upload: file, location, originalBytes, outputBytes: file.size, sourceBaseName}
    }

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const upload = new File([blob], nextFilename(sourceBaseName, ext), {type: blob.type})
    return {
      upload,
      location,
      originalBytes,
      outputBytes: upload.size,
      sourceBaseName,
    }
  } finally {
    bitmap.close()
  }
}