import { dialog, type BrowserWindow } from 'electron'
import { IpcChannels } from '@shared/types/ipc'
import type { ScanProgress, WatchedFolder } from '@shared/types/library'
import { folderIdSchema } from '@shared/schemas/library.schema'
import { createLogger, describeError } from '@shared/utils/logger'
import { handleIpc } from './ipc-util'
import { scanFolder } from '../library/scanner'
import { startWatching, stopWatching } from '../library/watcher'
import {
  getAllFolders,
  getFolderById,
  getFolderByPath,
  insertFolder,
  removeFolder
} from '../db/repositories/folder.repository'
import { getAllTracks, removeTracksByFolder } from '../db/repositories/track.repository'
import { rebuildLocalIndex } from '../search/search-index'
import { announceLibraryNow } from '../network/node'

const log = createLogger('ipc:library')

/** Keep the search index and network announcements in sync with the library. */
function syncLibraryDerivedState(): void {
  rebuildLocalIndex(getAllTracks())
  announceLibraryNow()
}

function sendToWindow(window: BrowserWindow, channel: string, payload: unknown): void {
  if (!window.isDestroyed()) {
    window.webContents.send(channel, payload)
  }
}

function watcherEvents(window: BrowserWindow): { onLibraryChanged: () => void } {
  return {
    onLibraryChanged: () => {
      syncLibraryDerivedState()
      sendToWindow(window, IpcChannels.libraryChanged, { reason: 'watcher' })
    }
  }
}

function runScan(window: BrowserWindow, folder: WatchedFolder): void {
  const onProgress = (progress: ScanProgress): void =>
    sendToWindow(window, IpcChannels.libraryScanProgress, progress)

  scanFolder(folder, onProgress)
    .then(() => {
      syncLibraryDerivedState()
      sendToWindow(window, IpcChannels.libraryChanged, { reason: 'scan' })
    })
    .catch((error) => log.error(`scan failed for ${folder.path}: ${describeError(error)}`))
}

export function registerLibraryIpc(window: BrowserWindow): void {
  handleIpc(IpcChannels.libraryAddFolder, async () => {
    const result = await dialog.showOpenDialog(window, {
      title: 'Add Music Folder',
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    const path = result.filePaths[0]
    if (getFolderByPath(path)) {
      throw new Error('That folder is already in the library')
    }

    const folder = insertFolder(path)
    startWatching(folder, watcherEvents(window))
    runScan(window, folder)
    return folder
  })

  handleIpc(IpcChannels.libraryRemoveFolder, async (rawId) => {
    const folderId = folderIdSchema.parse(rawId)
    await stopWatching(folderId)
    removeTracksByFolder(folderId)
    removeFolder(folderId)
    syncLibraryDerivedState()
    sendToWindow(window, IpcChannels.libraryChanged, { reason: 'folder-removed' })
  })

  handleIpc(IpcChannels.libraryGetFolders, () => getAllFolders())

  handleIpc(IpcChannels.libraryGetTracks, () => getAllTracks())

  handleIpc(IpcChannels.libraryRescanFolder, (rawId) => {
    const folderId = folderIdSchema.parse(rawId)
    const folder = getFolderById(folderId)
    if (!folder) {
      throw new Error('Folder not found')
    }
    runScan(window, folder)
  })
}

/** Restore watchers + freshness scans for all folders on app start. */
export function resumeLibrary(window: BrowserWindow): void {
  for (const folder of getAllFolders()) {
    startWatching(folder, watcherEvents(window))
    runScan(window, folder)
  }
}
