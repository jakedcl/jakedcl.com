import {photoBaseName} from '@/sanity/lib/photoFileCollect'
import {prepareCompressedPhotoUpload} from '@/sanity/lib/photoCompression'

export {prepareCompressedPhotoUpload}

/** Compresses in-browser and preserves GPS for Sanity gallery uploads. */
export async function preparePhotoUpload(file: File) {
  const prepared = await prepareCompressedPhotoUpload(file, photoBaseName(file.name))
  return {upload: prepared.upload, location: prepared.location}
}
