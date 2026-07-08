import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Track } from '@shared/types/track'
import type { ScanProgress, WatchedFolder } from '@shared/types/library'
import { createLogger, describeError } from '@shared/utils/logger'

const log = createLogger('library-store')

export interface LibraryStore {
  tracks: Track[]
  folders: WatchedFolder[]
  scans: Record<string, ScanProgress>
  selectedTrackId: string | null
  errorMessage: string | null

  refresh: () => Promise<void>
  addFolder: () => Promise<void>
  removeFolder: (folderId: string) => Promise<void>
  rescanFolder: (folderId: string) => Promise<void>
  selectTrack: (trackId: string | null) => void
  handleScanProgress: (progress: ScanProgress) => void
  clearError: () => void
}

export const useLibraryStore = create<LibraryStore>()(
  immer((set) => ({
    tracks: [],
    folders: [],
    scans: {},
    selectedTrackId: null,
    errorMessage: null,

    refresh: async () => {
      try {
        const [tracks, folders] = await Promise.all([
          window.api.library.getTracks(),
          window.api.library.getFolders()
        ])
        set((state) => {
          state.tracks = tracks
          state.folders = folders
        })
      } catch (error) {
        log.error(`refresh failed: ${describeError(error)}`)
        set((state) => {
          state.errorMessage = describeError(error)
        })
      }
    },

    addFolder: async () => {
      try {
        const folder = await window.api.library.addFolder()
        if (folder) {
          set((state) => {
            state.folders.push(folder)
          })
        }
      } catch (error) {
        set((state) => {
          state.errorMessage = describeError(error)
        })
      }
    },

    removeFolder: async (folderId) => {
      try {
        await window.api.library.removeFolder(folderId)
        set((state) => {
          state.folders = state.folders.filter((folder) => folder.id !== folderId)
          delete state.scans[folderId]
        })
      } catch (error) {
        set((state) => {
          state.errorMessage = describeError(error)
        })
      }
    },

    rescanFolder: async (folderId) => {
      try {
        await window.api.library.rescanFolder(folderId)
      } catch (error) {
        set((state) => {
          state.errorMessage = describeError(error)
        })
      }
    },

    selectTrack: (trackId) => {
      set((state) => {
        state.selectedTrackId = trackId
      })
    },

    handleScanProgress: (progress) => {
      set((state) => {
        if (progress.phase === 'done') {
          delete state.scans[progress.folderId]
        } else {
          state.scans[progress.folderId] = progress
        }
      })
    },

    clearError: () => {
      set((state) => {
        state.errorMessage = null
      })
    }
  }))
)
