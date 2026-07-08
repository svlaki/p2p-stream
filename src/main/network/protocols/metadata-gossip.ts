import type { Libp2p } from 'libp2p'
import type { Message } from '@libp2p/gossipsub'
import { fromString as uint8FromString, toString as uint8ToString } from 'uint8arrays'
import { extname } from 'node:path'
import { gossipAnnounceSchema, type GossipAnnounce } from '@shared/schemas/network.schema'
import type { RemoteTrackMeta } from '@shared/types/network'
import { createLogger, describeError } from '@shared/utils/logger'
import type { NetworkServices } from '../config'
import { applyAnnounce } from '../services/peer-tracker'
import { getAllTracks } from '../../db/repositories/track.repository'
import { upsertPeer } from '../../db/repositories/peer.repository'

const log = createLogger('gossip')

export const METADATA_TOPIC = '/music-app/metadata/1.0.0'

const ANNOUNCE_INTERVAL_MS = 60_000
const PAGE_SIZE = 500

let announceTimer: ReturnType<typeof setInterval> | null = null

export interface GossipEvents {
  onRemoteTracksChanged: () => void
}

function trackToMeta(track: {
  contentHash: string
  title: string
  artist: string
  album: string
  durationSec: number
  fileSizeBytes: number
  bitrateKbps: number | null
  codec: string | null
  filePath: string
}): RemoteTrackMeta {
  return {
    contentHash: track.contentHash,
    title: track.title,
    artist: track.artist,
    album: track.album,
    durationSec: track.durationSec,
    fileSizeBytes: track.fileSizeBytes,
    bitrateKbps: track.bitrateKbps,
    codec: track.codec,
    fileExt: extname(track.filePath).replace('.', '').toLowerCase() || 'mp3'
  }
}

/** Publish the full local library as one or more announce pages. */
export async function announceLibrary(node: Libp2p<NetworkServices>): Promise<void> {
  const metas = getAllTracks().map(trackToMeta)
  const pages: RemoteTrackMeta[][] = []
  for (let start = 0; start < metas.length; start += PAGE_SIZE) {
    pages.push(metas.slice(start, start + PAGE_SIZE))
  }
  if (pages.length === 0) {
    pages.push([])
  }

  for (const page of pages) {
    const message: GossipAnnounce = { type: 'announce', tracks: page }
    try {
      await node.services.pubsub.publish(METADATA_TOPIC, uint8FromString(JSON.stringify(message)))
    } catch (error) {
      // Expected when no peers are subscribed yet.
      log.debug(`announce publish skipped: ${describeError(error)}`)
    }
  }
}

function handleMessage(message: Message, ownPeerId: string, events: GossipEvents): void {
  if (message.topic !== METADATA_TOPIC || message.type !== 'signed') {
    return
  }
  const from = message.from.toString()
  if (from === ownPeerId) {
    return
  }
  try {
    const parsed = gossipAnnounceSchema.parse(JSON.parse(uint8ToString(message.data)))
    applyAnnounce(from, parsed.tracks)
    upsertPeer(from, parsed.tracks.length)
    log.info(`announce from ${from}: ${parsed.tracks.length} tracks`)
    events.onRemoteTracksChanged()
  } catch (error) {
    log.warn(`discarding invalid gossip from ${from}: ${describeError(error)}`)
  }
}

export function startGossip(node: Libp2p<NetworkServices>, events: GossipEvents): void {
  const ownPeerId = node.peerId.toString()
  node.services.pubsub.subscribe(METADATA_TOPIC)
  node.services.pubsub.addEventListener('message', (event) => {
    handleMessage(event.detail, ownPeerId, events)
  })

  void announceLibrary(node)
  announceTimer = setInterval(() => {
    void announceLibrary(node)
  }, ANNOUNCE_INTERVAL_MS)
}

export function stopGossip(node: Libp2p<NetworkServices>): void {
  if (announceTimer) {
    clearInterval(announceTimer)
    announceTimer = null
  }
  node.services.pubsub.unsubscribe(METADATA_TOPIC)
}
