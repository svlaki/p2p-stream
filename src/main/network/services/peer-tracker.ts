import type { PeerInfo, RemoteTrack, RemoteTrackMeta } from '@shared/types/network'

/**
 * In-memory view of the network's music, built from gossip:
 * which peers exist, what tracks they have, keyed by contentHash.
 */

const tracksByHash = new Map<string, RemoteTrackMeta>()
const peersByHash = new Map<string, Set<string>>()
const hashesByPeer = new Map<string, Set<string>>()
const lastSeenByPeer = new Map<string, string>()

export function applyAnnounce(peerId: string, tracks: RemoteTrackMeta[]): void {
  const previous = hashesByPeer.get(peerId) ?? new Set<string>()
  const announced = new Set<string>()

  for (const track of tracks) {
    announced.add(track.contentHash)
    tracksByHash.set(track.contentHash, track)
    let holders = peersByHash.get(track.contentHash)
    if (!holders) {
      holders = new Set()
      peersByHash.set(track.contentHash, holders)
    }
    holders.add(peerId)
  }

  // An announce is a full snapshot of a peer's library: drop stale claims.
  for (const hash of previous) {
    if (!announced.has(hash)) {
      dropClaim(peerId, hash)
    }
  }

  hashesByPeer.set(peerId, announced)
  lastSeenByPeer.set(peerId, new Date().toISOString())
}

function dropClaim(peerId: string, contentHash: string): void {
  const holders = peersByHash.get(contentHash)
  if (!holders) {
    return
  }
  holders.delete(peerId)
  if (holders.size === 0) {
    peersByHash.delete(contentHash)
    tracksByHash.delete(contentHash)
  }
}

export function removePeer(peerId: string): void {
  const hashes = hashesByPeer.get(peerId)
  if (hashes) {
    for (const hash of hashes) {
      dropClaim(peerId, hash)
    }
  }
  hashesByPeer.delete(peerId)
  lastSeenByPeer.delete(peerId)
}

export function getRemoteTracks(): RemoteTrack[] {
  return [...tracksByHash.values()]
    .map((meta) => ({
      ...meta,
      peerIds: [...(peersByHash.get(meta.contentHash) ?? [])]
    }))
    .sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title))
}

export function getRemoteTrack(contentHash: string): RemoteTrack | null {
  const meta = tracksByHash.get(contentHash)
  if (!meta) {
    return null
  }
  return { ...meta, peerIds: [...(peersByHash.get(contentHash) ?? [])] }
}

export function peersWithTrack(contentHash: string): string[] {
  return [...(peersByHash.get(contentHash) ?? [])]
}

export function getActivePeers(): PeerInfo[] {
  return [...hashesByPeer.entries()].map(([peerId, hashes]) => ({
    peerId,
    trackCount: hashes.size,
    lastSeenAt: lastSeenByPeer.get(peerId) ?? new Date().toISOString()
  }))
}

export function resetPeerTracker(): void {
  tracksByHash.clear()
  peersByHash.clear()
  hashesByPeer.clear()
  lastSeenByPeer.clear()
}
