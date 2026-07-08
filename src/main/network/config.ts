import { tcp } from '@libp2p/tcp'
import { webSockets } from '@libp2p/websockets'
import { noise } from '@chainsafe/libp2p-noise'
import { yamux } from '@chainsafe/libp2p-yamux'
import { identify } from '@libp2p/identify'
import { ping, type Ping } from '@libp2p/ping'
import { kadDHT } from '@libp2p/kad-dht'
import { gossipsub, type GossipSub } from '@libp2p/gossipsub'
import { mdns } from '@libp2p/mdns'
import { bootstrap } from '@libp2p/bootstrap'
import type { Libp2pOptions } from 'libp2p'
import type { PrivateKey } from '@libp2p/interface'
import type { Identify } from '@libp2p/identify'
import type { KadDHT } from '@libp2p/kad-dht'

export interface NetworkServices extends Record<string, unknown> {
  identify: Identify
  ping: Ping
  dht: KadDHT
  pubsub: GossipSub
}

/**
 * libp2p node config: TCP + WebSocket transports, noise encryption, yamux
 * muxing, mDNS for LAN discovery, Kademlia DHT + optional bootstrap nodes for
 * WAN discovery, GossipSub for metadata broadcast.
 */
export function buildNodeConfig(
  privateKey: PrivateKey,
  bootstrapAddrs: string[]
): Libp2pOptions<NetworkServices> {
  return {
    privateKey,
    addresses: {
      listen: ['/ip4/0.0.0.0/tcp/0', '/ip4/0.0.0.0/tcp/0/ws']
    },
    transports: [tcp(), webSockets()],
    connectionEncrypters: [noise()],
    streamMuxers: [yamux()],
    peerDiscovery:
      bootstrapAddrs.length > 0 ? [mdns(), bootstrap({ list: bootstrapAddrs })] : [mdns()],
    services: {
      identify: identify(),
      ping: ping(),
      dht: kadDHT({
        protocol: '/music-app/kad/1.0.0',
        clientMode: false
      }),
      pubsub: gossipsub({ allowPublishToZeroTopicPeers: true })
    }
  }
}
