# music-app

**Decentralized P2P music streaming with a Winamp-classic soul.**

Import the music you own; it becomes available to your peers. Browse and stream
straight from your friends' libraries — no server, no accounts, no cloud. Just
peers, gossip, and 256KB chunks. It really whips the llama.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Electron](https://img.shields.io/badge/Electron-35-47848f)
![libp2p](https://img.shields.io/badge/libp2p-3.x-8a2be2)
![React](https://img.shields.io/badge/React-18-61dafb)

## Features

- 🖥 **Winamp 2.x UI** — LCD time display, scrolling marquee, oscilloscope +
  spectrum visualizer, 10-band EQ with presets, green-on-black playlist
- 📁 **Library import** — point at folders; recursive scan, tag extraction
  (ID3/Vorbis/FLAC/MP4), cover art, live file-watching
- 🌐 **Serverless P2P** — peers discover each other via mDNS (LAN) and
  DHT/bootstrap (WAN), share track metadata over GossipSub
- 🎵 **Peer streaming** — any track on the network plays locally: fetched in
  256KB chunks over a custom libp2p protocol, SHA-256 verified, cached
- 🔎 **Instant search** — FlexSearch full-text over local + network tracks
- 📊 **Seed ratio** — upload/download accounting, persisted locally

## How it works

```mermaid
flowchart LR
    subgraph "Peer A (Electron)"
        A_UI[React UI<br/>Winamp skin] -->|IPC| A_MAIN[Main process]
        A_MAIN --> A_DB[(SQLite)]
        A_MAIN --> A_P2P[libp2p node]
    end
    subgraph "Peer B (Electron)"
        B_P2P[libp2p node] --> B_MAIN[Main process]
        B_MAIN --> B_DB[(SQLite)]
        B_MAIN -->|IPC| B_UI[React UI]
    end
    A_P2P <-. "GossipSub<br/>/music-app/metadata/1.0.0" .-> B_P2P
    A_P2P <-. "Chunks<br/>/music-app/chunk/1.0.0" .-> B_P2P
    A_P2P <-. "mDNS / DHT discovery" .-> B_P2P
```

1. **Import** — the scanner walks your folders, extracts tags with
   `music-metadata`, and content-addresses every file by SHA-256.
2. **Announce** — each peer broadcasts its library (hash + tags, never paths)
   on a GossipSub topic. Everyone builds a `contentHash → peers` map.
3. **Stream** — playing a remote track requests chunks from any peer that has
   it, verifies the reassembled file against its content hash, and hands a
   `media://` URL to the Howler/Web Audio pipeline.

Identical files dedupe automatically across the network — same bytes, same
hash, same track.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the deep dive and
[docs/PROTOCOL.md](docs/PROTOCOL.md) for the wire format.

## Getting started

```bash
npm install
npm run dev
```

Click **ADD DIR**, pick a music folder, double-click a track. Peers on the same
LAN find each other automatically; watch the **NETWORK** panel light up.

### Two instances on one machine

```bash
# terminal 1
npm run dev

# terminal 2 — separate profile, discovers instance 1 via mDNS
npm run build
MUSIC_APP_USERDATA=/tmp/music-app-peer2 npx electron .
```

### WAN peers (optional bootstrap node)

LAN needs nothing. For peers across the internet, run the tiny discovery-only
bootstrap node on a VPS and point clients at it:

```bash
# on the VPS
node --experimental-strip-types src/bootstrap/index.ts

# on each client
MUSIC_APP_BOOTSTRAP=/dns4/your-vps.example.com/tcp/4001/p2p/<peerId> npm run dev
```

The bootstrap node only helps peers find each other — it never sees your music.

## Scripts

| Command | What |
|---------|------|
| `npm run dev` | Dev app with HMR |
| `npm run build` | Production bundles |
| `npm run dist` | Packaged app for the current platform |
| `npm run typecheck` | Strict TS across main + renderer |
| `npm run lint` | ESLint (`no-console` enforced — structured logger only) |

## Tech stack

Electron + electron-vite · React 18 · TypeScript (strict) · js-libp2p 3
(TCP/WS + noise + yamux, Kademlia DHT, GossipSub, mDNS) · better-sqlite3 (WAL)
· FlexSearch · Howler.js + Web Audio · zustand + immer · zod

## Sharing etiquette

This is a utility for streaming music **you own** with people you know — a
private listening room, not a distribution platform. Be excellent to each
other.
