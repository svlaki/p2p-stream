export type PlaybackStatus = 'stopped' | 'playing' | 'paused' | 'buffering'

/**
 * A playable entry in the queue/playlist — local library track or a remote
 * track gossiped by a peer. `id` is namespaced: `local:<trackId>` or
 * `remote:<contentHash>`.
 */
export interface QueueTrack {
  id: string
  source: 'local' | 'remote'
  /** Bare local track id or contentHash (unnamespaced). */
  sourceId: string
  contentHash: string
  title: string
  artist: string
  album: string
  durationSec: number
  bitrateKbps: number | null
  sampleRateHz: number | null
  channels: number | null
  fileExt: string
}

export type RepeatMode = 'off' | 'all' | 'one'

export interface PlayerSnapshot {
  status: PlaybackStatus
  trackId: string | null
  positionSec: number
  durationSec: number
  volume: number
  balance: number
}
