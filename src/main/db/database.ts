import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'node:path'
import { createLogger } from '@shared/utils/logger'
import { runMigrations } from './migrations'

const log = createLogger('db')

let instance: Database.Database | null = null

export function initDatabase(): Database.Database {
  if (instance) {
    return instance
  }
  const dbPath = join(app.getPath('userData'), 'library.db')
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = NORMAL')
  runMigrations(db)
  instance = db
  log.info(`database ready at ${dbPath}`)
  return db
}

export function getDatabase(): Database.Database {
  if (!instance) {
    throw new Error('Database accessed before initDatabase()')
  }
  return instance
}

export function closeDatabase(): void {
  if (instance) {
    instance.close()
    instance = null
    log.info('database closed')
  }
}
