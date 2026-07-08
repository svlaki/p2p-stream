import { randomUUID } from 'node:crypto'
import { getDatabase } from '../database'
import type { Track, TrackInput } from '@shared/types/track'

interface TrackRow {
  id: string
  content_hash: string
  file_path: string
  folder_id: string
  title: string
  artist: string
  album: string
  album_artist: string | null
  genre: string | null
  year: number | null
  track_no: number | null
  disc_no: number | null
  duration_sec: number
  bitrate_kbps: number | null
  sample_rate_hz: number | null
  channels: number | null
  codec: string | null
  file_size_bytes: number
  file_mtime_ms: number
  cover_path: string | null
  added_at: string
  updated_at: string
}

function rowToTrack(row: TrackRow): Track {
  return {
    id: row.id,
    contentHash: row.content_hash,
    filePath: row.file_path,
    folderId: row.folder_id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    albumArtist: row.album_artist,
    genre: row.genre,
    year: row.year,
    trackNo: row.track_no,
    discNo: row.disc_no,
    durationSec: row.duration_sec,
    bitrateKbps: row.bitrate_kbps,
    sampleRateHz: row.sample_rate_hz,
    channels: row.channels,
    codec: row.codec,
    fileSizeBytes: row.file_size_bytes,
    fileMtimeMs: row.file_mtime_ms,
    coverPath: row.cover_path,
    addedAt: row.added_at,
    updatedAt: row.updated_at
  }
}

export function getAllTracks(): Track[] {
  const rows = getDatabase()
    .prepare<[], TrackRow>('SELECT * FROM tracks ORDER BY artist, album, disc_no, track_no, title')
    .all()
  return rows.map(rowToTrack)
}

export function getTrackById(id: string): Track | null {
  const row = getDatabase().prepare<[string], TrackRow>('SELECT * FROM tracks WHERE id = ?').get(id)
  return row ? rowToTrack(row) : null
}

export function getTrackByContentHash(contentHash: string): Track | null {
  const row = getDatabase()
    .prepare<[string], TrackRow>('SELECT * FROM tracks WHERE content_hash = ? LIMIT 1')
    .get(contentHash)
  return row ? rowToTrack(row) : null
}

export function getTrackByPath(filePath: string): Track | null {
  const row = getDatabase()
    .prepare<[string], TrackRow>('SELECT * FROM tracks WHERE file_path = ?')
    .get(filePath)
  return row ? rowToTrack(row) : null
}

export function upsertTrack(input: TrackInput): Track {
  const db = getDatabase()
  const existing = getTrackByPath(input.filePath)
  const now = new Date().toISOString()

  if (existing) {
    db.prepare(
      `UPDATE tracks SET
        content_hash = @contentHash, folder_id = @folderId, title = @title, artist = @artist,
        album = @album, album_artist = @albumArtist, genre = @genre, year = @year,
        track_no = @trackNo, disc_no = @discNo, duration_sec = @durationSec,
        bitrate_kbps = @bitrateKbps, sample_rate_hz = @sampleRateHz, channels = @channels,
        codec = @codec, file_size_bytes = @fileSizeBytes, file_mtime_ms = @fileMtimeMs,
        cover_path = @coverPath, updated_at = @updatedAt
      WHERE id = @id`
    ).run({ ...input, id: existing.id, updatedAt: now })
    return { ...existing, ...input, updatedAt: now }
  }

  const id = randomUUID()
  db.prepare(
    `INSERT INTO tracks (
      id, content_hash, file_path, folder_id, title, artist, album, album_artist, genre,
      year, track_no, disc_no, duration_sec, bitrate_kbps, sample_rate_hz, channels, codec,
      file_size_bytes, file_mtime_ms, cover_path, added_at, updated_at
    ) VALUES (
      @id, @contentHash, @filePath, @folderId, @title, @artist, @album, @albumArtist, @genre,
      @year, @trackNo, @discNo, @durationSec, @bitrateKbps, @sampleRateHz, @channels, @codec,
      @fileSizeBytes, @fileMtimeMs, @coverPath, @addedAt, @updatedAt
    )`
  ).run({ ...input, id, addedAt: now, updatedAt: now })

  return { ...input, id, addedAt: now, updatedAt: now }
}

export function removeTrackByPath(filePath: string): boolean {
  const result = getDatabase().prepare('DELETE FROM tracks WHERE file_path = ?').run(filePath)
  return result.changes > 0
}

export function removeTracksByFolder(folderId: string): number {
  const result = getDatabase().prepare('DELETE FROM tracks WHERE folder_id = ?').run(folderId)
  return result.changes
}

export function recordPlay(trackId: string): void {
  getDatabase()
    .prepare('INSERT INTO play_history (track_id, played_at) VALUES (?, ?)')
    .run(trackId, new Date().toISOString())
}
