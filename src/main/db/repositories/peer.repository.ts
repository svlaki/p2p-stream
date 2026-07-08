import { getDatabase } from '../database'
import type { PeerInfo } from '@shared/types/network'

export interface TransferTotals {
  uploadedBytes: number
  downloadedBytes: number
}

export function addUploadedBytes(bytes: number): void {
  getDatabase()
    .prepare('UPDATE transfer_stats SET uploaded_bytes = uploaded_bytes + ? WHERE id = 1')
    .run(bytes)
}

export function addDownloadedBytes(bytes: number): void {
  getDatabase()
    .prepare('UPDATE transfer_stats SET downloaded_bytes = downloaded_bytes + ? WHERE id = 1')
    .run(bytes)
}

export function getTransferTotals(): TransferTotals {
  const row = getDatabase()
    .prepare<
      [],
      { uploaded_bytes: number; downloaded_bytes: number }
    >('SELECT uploaded_bytes, downloaded_bytes FROM transfer_stats WHERE id = 1')
    .get()
  return {
    uploadedBytes: row?.uploaded_bytes ?? 0,
    downloadedBytes: row?.downloaded_bytes ?? 0
  }
}

export function upsertPeer(peerId: string, trackCount: number): void {
  getDatabase()
    .prepare(
      `INSERT INTO peers (peer_id, track_count, last_seen_at) VALUES (?, ?, ?)
       ON CONFLICT(peer_id) DO UPDATE SET track_count = excluded.track_count,
         last_seen_at = excluded.last_seen_at`
    )
    .run(peerId, trackCount, new Date().toISOString())
}

export function getKnownPeers(): PeerInfo[] {
  const rows = getDatabase()
    .prepare<
      [],
      { peer_id: string; track_count: number; last_seen_at: string }
    >('SELECT peer_id, track_count, last_seen_at FROM peers ORDER BY last_seen_at DESC')
    .all()
  return rows.map((row) => ({
    peerId: row.peer_id,
    trackCount: row.track_count,
    lastSeenAt: row.last_seen_at
  }))
}
