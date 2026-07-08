import { watch, type FSWatcher } from 'chokidar'
import type { WatchedFolder } from '@shared/types/library'
import { createLogger, describeError } from '@shared/utils/logger'
import { importFile, isAudioFile } from './scanner'
import { removeTrackByPath } from '../db/repositories/track.repository'

const log = createLogger('library:watcher')

const watchers = new Map<string, FSWatcher>()

export interface WatcherEvents {
  onLibraryChanged: () => void
}

/**
 * Watch a folder for added/changed/removed audio files and keep the database
 * in sync. Initial add events are ignored — the scanner owns initial import.
 */
export function startWatching(folder: WatchedFolder, events: WatcherEvents): void {
  if (watchers.has(folder.id)) {
    return
  }

  const watcher = watch(folder.path, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 1500, pollInterval: 200 }
  })

  const handleAddOrChange = async (filePath: string): Promise<void> => {
    if (!isAudioFile(filePath)) {
      return
    }
    const outcome = await importFile(filePath, folder.id)
    if (outcome === 'imported') {
      events.onLibraryChanged()
    }
  }

  watcher.on('add', (filePath) => {
    void handleAddOrChange(filePath)
  })
  watcher.on('change', (filePath) => {
    void handleAddOrChange(filePath)
  })
  watcher.on('unlink', (filePath) => {
    if (isAudioFile(filePath) && removeTrackByPath(filePath)) {
      events.onLibraryChanged()
    }
  })
  watcher.on('error', (error) => {
    log.warn(`watcher error for ${folder.path}: ${describeError(error)}`)
  })

  watchers.set(folder.id, watcher)
  log.info(`watching ${folder.path}`)
}

export async function stopWatching(folderId: string): Promise<void> {
  const watcher = watchers.get(folderId)
  if (watcher) {
    watchers.delete(folderId)
    await watcher.close()
  }
}

export async function stopAllWatchers(): Promise<void> {
  const closing = [...watchers.values()].map((watcher) => watcher.close())
  watchers.clear()
  await Promise.all(closing)
}
