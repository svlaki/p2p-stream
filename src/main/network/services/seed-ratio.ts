import {
  addDownloadedBytes,
  addUploadedBytes,
  getTransferTotals,
  type TransferTotals
} from '../../db/repositories/peer.repository'

/**
 * Tracks upload/download byte counts. Values are buffered in memory and
 * flushed to SQLite so chunk-serving doesn't hammer the database.
 */

let pendingUploaded = 0
let pendingDownloaded = 0
let flushTimer: ReturnType<typeof setTimeout> | null = null

function scheduleFlush(): void {
  if (flushTimer) {
    return
  }
  flushTimer = setTimeout(() => {
    flushTimer = null
    flushTransferStats()
  }, 2000)
}

export function recordUploaded(bytes: number): void {
  pendingUploaded += bytes
  scheduleFlush()
}

export function recordDownloaded(bytes: number): void {
  pendingDownloaded += bytes
  scheduleFlush()
}

export function flushTransferStats(): void {
  if (pendingUploaded > 0) {
    addUploadedBytes(pendingUploaded)
    pendingUploaded = 0
  }
  if (pendingDownloaded > 0) {
    addDownloadedBytes(pendingDownloaded)
    pendingDownloaded = 0
  }
}

export function getTotals(): TransferTotals {
  const persisted = getTransferTotals()
  return {
    uploadedBytes: persisted.uploadedBytes + pendingUploaded,
    downloadedBytes: persisted.downloadedBytes + pendingDownloaded
  }
}
