import { app } from 'electron'
import { join } from 'node:path'
import { mkdir, open, rename, stat, unlink } from 'node:fs/promises'
import { CHUNK_SIZE } from '@shared/constants'
import type { BufferingState } from '@shared/types/network'
import { hashFile } from '@shared/utils/content-hash'
import { createLogger, describeError } from '@shared/utils/logger'
import { getNode } from '../network/node'
import { fetchChunk } from '../network/protocols/chunk-transfer'
import { getRemoteTrack } from '../network/services/peer-tracker'
import { recordDownloaded } from '../network/services/seed-ratio'

const log = createLogger('audio-stream')

const readyTracks = new Map<string, string>()
const inFlight = new Map<string, Promise<string>>()

function cacheDir(): string {
  return join(app.getPath('userData'), 'remote-cache')
}

export function resolveRemotePath(contentHash: string): string | null {
  return readyTracks.get(contentHash) ?? null
}

/**
 * Download a remote track chunk-by-chunk from peers that have it, verify the
 * content hash, and cache it locally. Resolves to the cached file path.
 */
export async function ensureRemoteTrack(
  contentHash: string,
  onProgress: (state: BufferingState) => void
): Promise<string> {
  const existing = readyTracks.get(contentHash)
  if (existing) {
    onProgress({ phase: 'ready', contentHash })
    return existing
  }
  const pending = inFlight.get(contentHash)
  if (pending) {
    return pending
  }
  const download = downloadRemoteTrack(contentHash, onProgress).finally(() => {
    inFlight.delete(contentHash)
  })
  inFlight.set(contentHash, download)
  return download
}

async function downloadRemoteTrack(
  contentHash: string,
  onProgress: (state: BufferingState) => void
): Promise<string> {
  const node = getNode()
  const remote = getRemoteTrack(contentHash)
  if (!node || !remote) {
    const message = node ? 'Track is not available on the network' : 'Network is not running'
    onProgress({ phase: 'error', contentHash, message })
    throw new Error(message)
  }

  const finalPath = join(cacheDir(), `${contentHash}.${remote.fileExt}`)
  try {
    const cached = await stat(finalPath)
    if (cached.size === remote.fileSizeBytes) {
      readyTracks.set(contentHash, finalPath)
      onProgress({ phase: 'ready', contentHash })
      return finalPath
    }
  } catch {
    // not cached — download below
  }

  await mkdir(cacheDir(), { recursive: true })
  const partPath = `${finalPath}.part`
  const peers = [...remote.peerIds].sort(() => Math.random() - 0.5)
  if (peers.length === 0) {
    const message = 'No peers currently have this track'
    onProgress({ phase: 'error', contentHash, message })
    throw new Error(message)
  }

  const handle = await open(partPath, 'w')
  try {
    let totalChunks = Math.ceil(remote.fileSizeBytes / CHUNK_SIZE)
    let received = 0
    for (let index = 0; index < totalChunks; index += 1) {
      const chunk = await fetchChunkFromAnyPeer(node, peers, contentHash, index)
      totalChunks = chunk.totalChunks
      await handle.write(chunk.data, 0, chunk.data.length, index * CHUNK_SIZE)
      recordDownloaded(chunk.data.length)
      received += 1
      onProgress({ phase: 'fetching', contentHash, receivedChunks: received, totalChunks })
    }
  } catch (error) {
    await handle.close()
    await unlink(partPath).catch(() => undefined)
    const message = describeError(error)
    onProgress({ phase: 'error', contentHash, message })
    throw error instanceof Error ? error : new Error(message)
  }
  await handle.close()

  const digest = await hashFile(partPath)
  if (digest !== contentHash) {
    await unlink(partPath).catch(() => undefined)
    const message = 'Downloaded data failed integrity check'
    onProgress({ phase: 'error', contentHash, message })
    throw new Error(message)
  }

  await rename(partPath, finalPath)
  readyTracks.set(contentHash, finalPath)
  onProgress({ phase: 'ready', contentHash })
  log.info(`fetched ${contentHash} (${remote.fileSizeBytes} bytes) from the network`)
  return finalPath
}

async function fetchChunkFromAnyPeer(
  node: NonNullable<ReturnType<typeof getNode>>,
  peers: string[],
  contentHash: string,
  chunkIndex: number
): Promise<{ totalChunks: number; data: Uint8Array }> {
  let lastError = 'no peers tried'
  for (const peerId of peers) {
    try {
      const chunk = await fetchChunk(node, peerId, contentHash, chunkIndex)
      if (chunk) {
        return chunk
      }
      lastError = `peer ${peerId} does not have chunk ${chunkIndex}`
    } catch (error) {
      lastError = describeError(error)
      log.warn(`chunk ${chunkIndex} from ${peerId} failed: ${lastError}`)
    }
  }
  throw new Error(`Could not fetch chunk ${chunkIndex}: ${lastError}`)
}
