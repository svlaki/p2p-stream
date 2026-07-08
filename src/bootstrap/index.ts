/**
 * Standalone bootstrap node for VPS deployment. Peers use it only for
 * discovery/relay of DHT records — it never stores or serves music.
 *
 * Run (Node 22+):  node --experimental-strip-types src/bootstrap/index.ts
 * Env:             BOOTSTRAP_PORT (default 4001), BOOTSTRAP_KEY_FILE (default ./bootstrap-key)
 */
import { createLibp2p } from 'libp2p'
import { tcp } from '@libp2p/tcp'
import { webSockets } from '@libp2p/websockets'
import { noise } from '@chainsafe/libp2p-noise'
import { yamux } from '@chainsafe/libp2p-yamux'
import { identify } from '@libp2p/identify'
import { kadDHT } from '@libp2p/kad-dht'
import {
  generateKeyPair,
  privateKeyFromProtobuf,
  privateKeyToProtobuf
} from '@libp2p/crypto/keys'
import type { PrivateKey } from '@libp2p/interface'
import { readFile, writeFile } from 'node:fs/promises'

const PORT = Number(process.env.BOOTSTRAP_PORT ?? 4001)
const KEY_FILE = process.env.BOOTSTRAP_KEY_FILE ?? './bootstrap-key'

async function loadOrCreateKey(): Promise<PrivateKey> {
  try {
    return privateKeyFromProtobuf(new Uint8Array(await readFile(KEY_FILE)))
  } catch {
    const key = await generateKeyPair('Ed25519')
    await writeFile(KEY_FILE, Buffer.from(privateKeyToProtobuf(key)), { mode: 0o600 })
    return key
  }
}

const node = await createLibp2p({
  privateKey: await loadOrCreateKey(),
  addresses: {
    listen: [`/ip4/0.0.0.0/tcp/${PORT}`, `/ip4/0.0.0.0/tcp/${PORT + 1}/ws`]
  },
  transports: [tcp(), webSockets()],
  connectionEncrypters: [noise()],
  streamMuxers: [yamux()],
  services: {
    identify: identify(),
    dht: kadDHT({ protocol: '/music-app/kad/1.0.0', clientMode: false })
  }
})

process.stdout.write(`bootstrap node ${node.peerId.toString()}\n`)
for (const addr of node.getMultiaddrs()) {
  process.stdout.write(`listening: ${addr.toString()}\n`)
}

const shutdown = (): void => {
  void node.stop().then(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
