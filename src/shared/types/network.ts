/** Track metadata as gossiped over the network — no local paths, no ids. */
export interface RemoteTrackMeta {
  contentHash: string
  title: string
  artist: string
  album: string
  durationSec: number
  fileSizeBytes: number
  bitrateKbps: number | null
  codec: string | null
  /** File extension without the dot, e.g. "mp3" — used as a decode hint. */
  fileExt: string
}

/** A gossiped track plus the peers known to have it. */
export interface RemoteTrack extends RemoteTrackMeta {
  peerIds: string[]
}

export interface PeerInfo {
  peerId: string
  trackCount: number
  lastSeenAt: string
}

export interface NetworkStatus {
  running: boolean
  peerId: string | null
  connectedPeers: number
  listenAddrs: string[]
  uploadedBytes: number
  downloadedBytes: number
}

export interface SearchResultItem {
  source: 'local' | 'remote'
  /** Local track id, or contentHash for remote results. */
  id: string
  contentHash: string
  title: string
  artist: string
  album: string
  durationSec: number
}

export type BufferingState =
  | { phase: 'idle' }
  | { phase: 'fetching'; contentHash: string; receivedChunks: number; totalChunks: number }
  | { phase: 'ready'; contentHash: string }
  | { phase: 'error'; contentHash: string; message: string }
