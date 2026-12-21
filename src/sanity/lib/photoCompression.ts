import {photoLocationFrom, type PhotoLocation} from '@/lib/photoLocation'

export const PHOTO_MAX_DIMENSION = 2000
export const PHOTO_WEBP_QUALITY = 0.8
export const PHOTO_JPEG_FALLBACK_QUALITY = 0.82

export type PreparedPhotoUpload = {
  upload: File
  location?: PhotoLocation
  originalBytes: number
  outputBytes: number
  /** Basename from the source file, for dedupe before extension changes. */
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
 * Canvas re-encoding strips EXIF, so GPS must be extracted first.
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