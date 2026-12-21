import {photoLocationFrom} from '@/lib/photoLocation'

export async function preparePhotoUpload(file: File) {
  if (!/\.(heic|heif)$/i.test(file.name) && !/^image\/hei[cf](?:-sequence)?$/i.test(file.type)) {
    return {upload: file, location: undefined}
  }

  const [{heicTo}, {default: exifr}] = await Promise.all([import('heic-to/next'), import('exifr')])
  const coords = await exifr.gps(file).catch(() => undefined)
  const location = photoLocationFrom(coords?.latitude, coords?.longitude)
  const jpeg = await heicTo({blob: file, type: 'image/jpeg', quality: 0.94})
  const filename = file.name.replace(/\.(heic|heif)$/i, '') + '.jpg'
  return {upload: new File([jpeg], filename, {type: 'image/jpeg'}), location}
}
