import { Index } from 'flexsearch'
import type { SearchResultItem } from '@shared/types/network'
import type { Track } from '@shared/types/track'
import type { RemoteTrack } from '@shared/types/network'

/**
 * Full-text search over everything playable: local library + gossiped remote
 * tracks. Entry ids are namespaced `local:<trackId>` / `remote:<contentHash>`;
 * remote entries whose contentHash exists locally are skipped (dedupe).
 */

const index = new Index({ tokenize: 'forward' })
const items = new Map<string, SearchResultItem>()
const localHashes = new Set<string>()

function searchableText(item: SearchResultItem): string {
  return `${item.title} ${item.artist} ${item.album}`
}

function addItem(item: SearchResultItem): void {
  const key = `${item.source}:${item.id}`
  if (items.has(key)) {
    index.update(key, searchableText(item))
  } else {
    index.add(key, searchableText(item))
  }
  items.set(key, item)
}

function removeKeys(predicate: (key: string) => boolean): void {
  for (const key of [...items.keys()]) {
    if (predicate(key)) {
      index.remove(key)
      items.delete(key)
    }
  }
}

export function rebuildLocalIndex(tracks: Track[]): void {
  removeKeys((key) => key.startsWith('local:'))
  localHashes.clear()
  for (const track of tracks) {
    localHashes.add(track.contentHash)
    addItem({
      source: 'local',
      id: track.id,
      contentHash: track.contentHash,
      title: track.title,
      artist: track.artist,
      album: track.album,
      durationSec: track.durationSec
    })
  }
  // Local tracks may now shadow previously indexed remote entries.
  removeKeys((key) => {
    const item = items.get(key)
    return key.startsWith('remote:') && item !== undefined && localHashes.has(item.contentHash)
  })
}

export function rebuildRemoteIndex(remoteTracks: RemoteTrack[]): void {
  removeKeys((key) => key.startsWith('remote:'))
  for (const track of remoteTracks) {
    if (localHashes.has(track.contentHash)) {
      continue
    }
    addItem({
      source: 'remote',
      id: track.contentHash,
      contentHash: track.contentHash,
      title: track.title,
      artist: track.artist,
      album: track.album,
      durationSec: track.durationSec
    })
  }
}

export function searchTracks(query: string, limit: number): SearchResultItem[] {
  const keys = index.search(query, { limit }) as string[]
  const results: SearchResultItem[] = []
  for (const key of keys) {
    const item = items.get(String(key))
    if (item) {
      results.push(item)
    }
  }
  return results
}
