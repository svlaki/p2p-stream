import { readdir, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { AUDIO_EXTENSIONS } from '@shared/constants'
import type { ScanProgress, WatchedFolder } from '@shared/types/library'
import type { Track } from '@shared/types/track'
import { trackInputSchema } from '@shared/schemas/track.schema'
import { hashFile } from '@shared/utils/content-hash'
import { createLogger, describeError } from '@shared/utils/logger'
import { extractMetadata } from './metadata-extractor'
import { getTrackByPath, upsertTrack } from '../db/repositories/track.repository'

const log = createLogger('library:scanner')

export function isAudioFile(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return (AUDIO_EXTENSIONS as readonly string[]).includes(ext)
}

async function enumerateAudioFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry): Promise<string[]> => {
      if (entry.name.startsWith('.')) {
        return []
      }
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        return enumerateAudioFiles(fullPath)
      }
      if (entry.isFile() && isAudioFile(fullPath)) {
        return [fullPath]
      }
      return []
    })
  )
  return nested.flat()
}

export type ImportOutcome = 'imported' | 'skipped' | 'failed'

/**
 * Import a single audio file: skip when unchanged (same size + mtime), otherwise
 * hash, extract metadata, and upsert into the database.
 */
export async function importFile(filePath: string, folderId: string): Promise<ImportOutcome> {
  try {
    const stats = await stat(filePath)
    const existing = getTrackByPath(filePath)
    if (
      existing &&
      existing.fileSizeBytes === stats.size &&
      existing.fileMtimeMs === Math.floor(stats.mtimeMs)
    ) {
      return 'skipped'
    }

    const contentHash = await hashFile(filePath)
    const metadata = await extractMetadata(filePath, contentHash)
    const input = trackInputSchema.parse({
      ...metadata,
      contentHash,
      filePath,
      folderId,
      fileSizeBytes: stats.size,
      fileMtimeMs: Math.floor(stats.mtimeMs)
    })
    upsertTrack(input)
    return 'imported'
  } catch (error) {
    log.warn(`failed to import ${filePath}: ${describeError(error)}`)
    return 'failed'
  }
}

/**
 * Scan a watched folder recursively, importing every audio file. Emits progress
 * after enumeration and after each file.
 */
export async function scanFolder(
  folder: WatchedFolder,
  onProgress: (progress: ScanProgress) => void
): Promise<void> {
  const base: ScanProgress = {
    folderId: folder.id,
    folderPath: folder.path,
    phase: 'enumerating',
    totalFiles: 0,
    processedFiles: 0,
    importedFiles: 0,
    skippedFiles: 0,
    failedFiles: 0,
    currentFile: null,
    error: null
  }
  onProgress(base)

  let files: string[]
  try {
    files = await enumerateAudioFiles(folder.path)
  } catch (error) {
    onProgress({ ...base, phase: 'error', error: describeError(error) })
    throw new Error(`Failed to enumerate ${folder.path}: ${describeError(error)}`)
  }

  let progress: ScanProgress = { ...base, phase: 'importing', totalFiles: files.length }
  onProgress(progress)

  for (const filePath of files) {
    const outcome = await importFile(filePath, folder.id)
    progress = {
      ...progress,
      processedFiles: progress.processedFiles + 1,
      importedFiles: progress.importedFiles + (outcome === 'imported' ? 1 : 0),
      skippedFiles: progress.skippedFiles + (outcome === 'skipped' ? 1 : 0),
      failedFiles: progress.failedFiles + (outcome === 'failed' ? 1 : 0),
      currentFile: filePath
    }
    onProgress(progress)
  }

  onProgress({ ...progress, phase: 'done', currentFile: null })
  log.info(
    `scan of ${folder.path} done: ${progress.importedFiles} imported, ` +
      `${progress.skippedFiles} skipped, ${progress.failedFiles} failed`
  )
}

/** Remove tracks whose files no longer exist on disk. */
export async function pruneMissingFiles(tracks: Track[], remove: (path: string) => void): Promise<number> {
  let pruned = 0
  for (const track of tracks) {
    try {
      await stat(track.filePath)
    } catch {
      remove(track.filePath)
      pruned += 1
    }
  }
  return pruned
}
