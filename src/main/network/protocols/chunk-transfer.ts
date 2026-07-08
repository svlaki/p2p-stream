import type { Libp2p } from 'libp2p'
import type { Stream } from '@libp2p/interface'
import * as lp from 'it-length-prefixed'
import { fromString as uint8FromString, toString as uint8ToString } from 'uint8arrays'
import {
  chunkRequestSchema,
  chunkResponseHeaderSchema,
  type ChunkResponseHeader
} from '@shared/schemas/network.schema'
import { createLogger, describeError } from '@shared/utils/logger'
import type { NetworkServices } from '../config'
import { chunkCount, readChunk } from '../../library/chunker'
import { getTrackByContentHash } from '../../db/repositories/track.repository'
import { recordUploaded } from '../services/seed-ratio'

const log = createLogger('chunk-transfer')

export const CHUNK_PROTOCOL = '/music-app/chunk/1.0.0'

const DIAL_TIMEOUT_MS = 15_000

/** Write length-prefixed frames to a stream, respecting the new send() API. */
function sendFrames(stream: Stream, frames: Uint8Array[]): void {
  for (const encoded of lp.encode(frames)) {
    stream.send(encoded)
  }
}

/** Read up to `count` length-prefixed frames from a stream. */
async function readFrames(stream: Stream, count: number): Promise<Uint8Array[]> {
  const frames: Uint8Array[] = []
  for await (const frame of lp.decode(stream)) {
    frames.push(frame.subarray())
    if (frames.length >= count) {
      break
    }
  }
  return frames
}

async function buildResponse(
  requestBytes: Uint8Array
): Promise<{ header: ChunkResponseHeader; data: Uint8Array }> {
  const request = chunkRequestSchema.parse(JSON.parse(uint8ToString(requestBytes)))
  const track = getTrackByContentHash(request.contentHash)
  if (!track) {
    return { header: { found: false, totalChunks: 0, chunkSizeBytes: 0 }, data: new Uint8Array(0) }
  }
  const total = chunkCount(track.fileSizeBytes)
  const chunk = await readChunk(track.filePath, request.chunkIndex)
  if (!chunk) {
    return {
      header: { found: false, totalChunks: total, chunkSizeBytes: 0 },
      data: new Uint8Array(0)
    }
  }
  return {
    header: { found: true, totalChunks: total, chunkSizeBytes: chunk.length },
    data: chunk
  }
}

async function serveChunkStream(stream: Stream): Promise<void> {
  try {
    const [requestBytes] = await readFrames(stream, 1)
    if (!requestBytes) {
      await stream.close()
      return
    }
    const { header, data } = await buildResponse(requestBytes)
    sendFrames(stream, [uint8FromString(JSON.stringify(header)), data])
    if (header.found) {
      recordUploaded(data.length)
    }
    await stream.close()
  } catch (error) {
    log.warn(`failed to serve chunk request: ${describeError(error)}`)
    stream.abort(new Error('chunk request failed'))
  }
}

export async function registerChunkProtocol(node: Libp2p<NetworkServices>): Promise<void> {
  await node.handle(CHUNK_PROTOCOL, (stream) => {
    void serveChunkStream(stream)
  })
}

export interface FetchedChunk {
  totalChunks: number
  data: Uint8Array
}

/**
 * Fetch a single chunk from a connected peer. Returns null when the peer
 * doesn't have the track/chunk.
 */
export async function fetchChunk(
  node: Libp2p<NetworkServices>,
  peerIdString: string,
  contentHash: string,
  chunkIndex: number
): Promise<FetchedChunk | null> {
  const peer = node.getPeers().find((peerId) => peerId.toString() === peerIdString)
  if (!peer) {
    throw new Error(`Peer ${peerIdString} is not connected`)
  }

  const stream = await node.dialProtocol(peer, CHUNK_PROTOCOL, {
    signal: AbortSignal.timeout(DIAL_TIMEOUT_MS)
  })
  try {
    sendFrames(stream, [uint8FromString(JSON.stringify({ contentHash, chunkIndex }))])

    const frames = await readFrames(stream, 2)
    if (frames.length === 0) {
      throw new Error('empty chunk response')
    }
    const header = chunkResponseHeaderSchema.parse(JSON.parse(uint8ToString(frames[0])))
    if (!header.found) {
      return null
    }
    const data = frames[1] ?? new Uint8Array(0)
    if (data.length !== header.chunkSizeBytes) {
      throw new Error(`chunk size mismatch: got ${data.length}, want ${header.chunkSizeBytes}`)
    }
    return { totalChunks: header.totalChunks, data }
  } finally {
    await stream.close().catch(() => stream.abort(new Error('close failed')))
  }
}
