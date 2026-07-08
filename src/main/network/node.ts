import { createLibp2p, type Libp2p } from 'libp2p'
import {
  generateKeyPair,
  privateKeyFromProtobuf,
  privateKeyToProtobuf
} from '@libp2p/crypto/keys'
import type { PrivateKey } from '@libp2p/interface'
import { app } from 'electron'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import type { NetworkStatus } from '@shared/types/network'
import { createLogger, describeError } from '@shared/utils/logger'
import { buildNodeConfig, type NetworkServices } from './config'
import { getBootstrapAddrs } from './bootstrap'
import { startGossip, stopGossip, announceLibrary } from './protocols/metadata-gossip'
import { registerChunkProtocol } from './protocols/chunk-transfer'
import { removePeer, resetPeerTracker } from './services/peer-tracker'
import { getTotals, flushTransferStats } from './services/seed-ratio'

const log = createLogger('network')

let node: Libp2p<NetworkServices> | null = null

export interface NetworkEvents {
  onStatusChanged: () => void
  onRemoteTracksChanged: () => void
}

async function loadOrCreatePrivateKey(): Promise<PrivateKey> {
  const keyPath = join(app.getPath('userData'), 'peer-key')
  try {
    const stored = await readFile(keyPath)
    return privateKeyFromProtobuf(new Uint8Array(stored))
  } catch {
    const key = await generateKeyPair('Ed25519')
    await writeFile(keyPath, Buffer.from(privateKeyToProtobuf(key)), { mode: 0o600 })
    return key
  }
}

export async function startNetwork(events: NetworkEvents): Promise<void> {
  if (node) {
    return
  }
  const privateKey = await loadOrCreatePrivateKey()
  const created = await createLibp2p(buildNodeConfig(privateKey, getBootstrapAddrs()))
  node = created

  await registerChunkProtocol(created)
  startGossip(created, events)

  created.addEventListener('peer:connect', (event) => {
    log.info(`peer connected: ${event.detail.toString()}`)
    events.onStatusChanged()
    // A newcomer wants our library; re-announce shortly after connecting so
    // gossipsub has time to graft the topic mesh.
    setTimeout(() => {
      if (node) {
        void announceLibrary(node)
      }
    }, 2000)
  })
  created.addEventListener('peer:disconnect', (event) => {
    const peerId = event.detail.toString()
    log.info(`peer disconnected: ${peerId}`)
    removePeer(peerId)
    events.onStatusChanged()
    events.onRemoteTracksChanged()
  })

  log.info(
    `libp2p started as ${created.peerId.toString()}, listening on ` +
      created
        .getMultiaddrs()
        .map((addr) => addr.toString())
        .join(', ')
  )
}

export async function stopNetwork(): Promise<void> {
  if (!node) {
    return
  }
  const stopping = node
  node = null
  try {
    stopGossip(stopping)
    flushTransferStats()
    await stopping.stop()
    resetPeerTracker()
    log.info('libp2p stopped')
  } catch (error) {
    log.warn(`error stopping libp2p: ${describeError(error)}`)
  }
}

export function getNode(): Libp2p<NetworkServices> | null {
  return node
}

export function getNetworkStatus(): NetworkStatus {
  const totals = getTotals()
  if (!node) {
    return {
      running: false,
      peerId: null,
      connectedPeers: 0,
      listenAddrs: [],
      uploadedBytes: totals.uploadedBytes,
      downloadedBytes: totals.downloadedBytes
    }
  }
  return {
    running: true,
    peerId: node.peerId.toString(),
    connectedPeers: node.getPeers().length,
    listenAddrs: node.getMultiaddrs().map((addr) => addr.toString()),
    uploadedBytes: totals.uploadedBytes,
    downloadedBytes: totals.downloadedBytes
  }
}

/** Re-announce the local library (call after scans/imports change it). */
export function announceLibraryNow(): void {
  if (node) {
    void announceLibrary(node)
  }
}
