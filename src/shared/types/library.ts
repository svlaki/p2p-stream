export interface WatchedFolder {
  id: string
  path: string
  trackCount: number
  createdAt: string
}

export type ScanPhase = 'enumerating' | 'importing' | 'done' | 'error'

export interface ScanProgress {
  folderId: string
  folderPath: string
  phase: ScanPhase
  totalFiles: number
  processedFiles: number
  importedFiles: number
  skippedFiles: number
  failedFiles: number
  currentFile: string | null
  error: string | null
}
