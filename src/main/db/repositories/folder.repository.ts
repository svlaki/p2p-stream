import { randomUUID } from 'node:crypto'
import { getDatabase } from '../database'
import type { WatchedFolder } from '@shared/types/library'

interface FolderRow {
  id: string
  path: string
  created_at: string
  track_count: number
}

const SELECT_WITH_COUNT = `
  SELECT wf.id, wf.path, wf.created_at,
    (SELECT COUNT(*) FROM tracks t WHERE t.folder_id = wf.id) AS track_count
  FROM watched_folders wf
`

function rowToFolder(row: FolderRow): WatchedFolder {
  return {
    id: row.id,
    path: row.path,
    trackCount: row.track_count,
    createdAt: row.created_at
  }
}

export function getAllFolders(): WatchedFolder[] {
  const rows = getDatabase()
    .prepare<[], FolderRow>(`${SELECT_WITH_COUNT} ORDER BY wf.created_at`)
    .all()
  return rows.map(rowToFolder)
}

export function getFolderById(id: string): WatchedFolder | null {
  const row = getDatabase()
    .prepare<[string], FolderRow>(`${SELECT_WITH_COUNT} WHERE wf.id = ?`)
    .get(id)
  return row ? rowToFolder(row) : null
}

export function getFolderByPath(path: string): WatchedFolder | null {
  const row = getDatabase()
    .prepare<[string], FolderRow>(`${SELECT_WITH_COUNT} WHERE wf.path = ?`)
    .get(path)
  return row ? rowToFolder(row) : null
}

export function insertFolder(path: string): WatchedFolder {
  const id = randomUUID()
  const createdAt = new Date().toISOString()
  getDatabase()
    .prepare('INSERT INTO watched_folders (id, path, created_at) VALUES (?, ?, ?)')
    .run(id, path, createdAt)
  return { id, path, trackCount: 0, createdAt }
}

export function removeFolder(id: string): void {
  getDatabase().prepare('DELETE FROM watched_folders WHERE id = ?').run(id)
}
