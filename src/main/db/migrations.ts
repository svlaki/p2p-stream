import type Database from 'better-sqlite3'
import { createLogger } from '@shared/utils/logger'

const log = createLogger('db:migrations')

interface Migration {
  version: number
  name: string
  sql: string
}

const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial-schema',
    sql: `
      CREATE TABLE watched_folders (
        id TEXT PRIMARY KEY,
        path TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL
      );

      CREATE TABLE tracks (
        id TEXT PRIMARY KEY,
        content_hash TEXT NOT NULL,
        file_path TEXT NOT NULL UNIQUE,
        folder_id TEXT NOT NULL REFERENCES watched_folders(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        artist TEXT NOT NULL,
        album TEXT NOT NULL,
        album_artist TEXT,
        genre TEXT,
        year INTEGER,
        track_no INTEGER,
        disc_no INTEGER,
        duration_sec REAL NOT NULL,
        bitrate_kbps REAL,
        sample_rate_hz INTEGER,
        channels INTEGER,
        codec TEXT,
        file_size_bytes INTEGER NOT NULL,
        file_mtime_ms INTEGER NOT NULL,
        cover_path TEXT,
        added_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX idx_tracks_content_hash ON tracks(content_hash);
      CREATE INDEX idx_tracks_folder_id ON tracks(folder_id);
      CREATE INDEX idx_tracks_artist ON tracks(artist);
      CREATE INDEX idx_tracks_album ON tracks(album);

      CREATE TABLE play_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
        played_at TEXT NOT NULL
      );

      CREATE INDEX idx_play_history_track_id ON play_history(track_id);
    `
  },
  {
    version: 2,
    name: 'p2p-transfer-stats',
    sql: `
      CREATE TABLE transfer_stats (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        uploaded_bytes INTEGER NOT NULL DEFAULT 0,
        downloaded_bytes INTEGER NOT NULL DEFAULT 0
      );
      INSERT INTO transfer_stats (id) VALUES (1);

      CREATE TABLE peers (
        peer_id TEXT PRIMARY KEY,
        track_count INTEGER NOT NULL DEFAULT 0,
        last_seen_at TEXT NOT NULL
      );
    `
  }
]

export function runMigrations(db: Database.Database): void {
  const current = db.pragma('user_version', { simple: true }) as number
  const pending = MIGRATIONS.filter((migration) => migration.version > current)

  for (const migration of pending) {
    const apply = db.transaction(() => {
      db.exec(migration.sql)
      db.pragma(`user_version = ${migration.version}`)
    })
    apply()
    log.info(`applied migration ${migration.version}: ${migration.name}`)
  }
}
