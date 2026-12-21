const PHOTO_EXTENSIONS = /\.(jpe?g|png|heic|heif|webp)$/i

/** Photos only: by MIME type, or by extension when the browser does not report one. */
export function isPhotoUploadFile(file: {name: string; type: string}): boolean {
  if (/^image\/hei[cf](?:-sequence)?$/i.test(file.type)) return true
  return file.type.startsWith('image/') || PHOTO_EXTENSIONS.test(file.name)
}

/** Paths to drop when ingesting a photo folder (not shown as skip rows). */
export function shouldIgnorePhotoUploadPath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '')
  if (!normalized || normalized.endsWith('/')) return true

  const segments = normalized.split('/')
  const base = segments[segments.length - 1] ?? ''

  if (segments.some((part) => part === '__MACOSX' || part === 'si_cache')) return true
  if (base.startsWith('._') || base === '.DS_Store') return true
  if (base.startsWith('.')) return true

  return false
}

export type PhotoIngestItem = {
  file: File
  /** Basename used for dedupe and display. */
  baseName: string
  fromContainer: boolean
}

export function photoBaseName(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '')
  const parts = normalized.split('/')
  return parts[parts.length - 1] ?? relativePath
}

export function photoItemsFromFileList(list: FileList | File[], fromContainer: boolean): PhotoIngestItem[] {
  const items: PhotoIngestItem[] = []
  for (const file of Array.from(list)) {
    const relativePath = (file as File & {webkitRelativePath?: string}).webkitRelativePath || file.name
    const baseName = photoBaseName(relativePath)
    if (shouldIgnorePhotoUploadPath(relativePath)) continue
    if (!isPhotoUploadFile({name: baseName, type: file.type})) continue
    items.push({file, baseName, fromContainer})
  }
  return items
}

function readDirectoryEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    reader.readEntries(resolve, reject)
  })
}

async function readAllDirectoryEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  const all: FileSystemEntry[] = []
  for (;;) {
    const batch = await readDirectoryEntries(reader)
    if (batch.length === 0) break
    all.push(...batch)
  }
  return all
}

async function traverseFileSystemEntry(
  entry: FileSystemEntry,
  prefix: string,
  out: PhotoIngestItem[],
): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      ;(entry as FileSystemFileEntry).file(resolve, reject)
    })
    const relativePath = prefix ? `${prefix}/${file.name}` : file.name
    if (shouldIgnorePhotoUploadPath(relativePath)) return
    const baseName = photoBaseName(relativePath)
    if (!isPhotoUploadFile({name: baseName, type: file.type})) return
    out.push({file, baseName, fromContainer: true})
    return
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader()
    const children = await readAllDirectoryEntries(reader)
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name
    for (const child of children) {
      await traverseFileSystemEntry(child, nextPrefix, out)
    }
  }
}

export async function collectPhotosFromDataTransfer(dataTransfer: DataTransfer): Promise<PhotoIngestItem[]> {
  const items: PhotoIngestItem[] = []
  const entries: FileSystemEntry[] = []
  for (const item of Array.from(dataTransfer.items)) {
    if (item.kind !== 'file') continue
    const entry = item.webkitGetAsEntry?.()
    if (entry) entries.push(entry)
  }
  if (entries.length > 0) {
    for (const entry of entries) {
      await traverseFileSystemEntry(entry, '', items)
    }
    return items
  }
  return photoItemsFromFileList(dataTransfer.files, true)
}

export function normalizePhotoDedupeKey(baseName: string): string {
  return baseName.trim().toLowerCase()
}