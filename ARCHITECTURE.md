# Architecture

Every install is a full, equal node: library, index, and streaming server in
one. There is no central anything — two peers on a LAN are a complete network.

## Process model

```
Electron app (one peer)
├── Main process (ESM, Node)
│   ├── libp2p node ─ transports: TCP + WebSocket · noise · yamux
│   │   ├── mDNS + optional bootstrap list (peer discovery)
│   │   ├── Kademlia DHT  /music-app/kad/1.0.0
│   │   ├── GossipSub     /music-app/metadata/1.0.0   (library announcements)
│   │   └── Chunk proto   /music-app/chunk/1.0.0      (audio transfer)
│   ├── SQLite (better-sqlite3, WAL) — tracks, folders, play history, transfer stats
│   ├── Scanner: walk → music-metadata → SHA-256 → upsert
│   ├── Watcher: chokidar, add/change/unlink sync
│   ├── FlexSearch index (local + gossiped tracks)
│   └── media:// protocol handler (streams files to the renderer)
├── Preload — contextBridge: typed `window.api`, IPC result envelope
└── Renderer (React, sandboxless but context-isolated)
    ├── zustand + immer stores (player / library / network)
    ├── Howler (Web Audio) → preamp → 10× BiquadFilter (EQ) → analyser → out
    └── Winamp-classic skin (pure CSS: bevels, gradients, LCD glow)
```

### Why libp2p lives in the main process

Renderer processes can't host TCP listeners, and libp2p's Node transports
assume a real Node environment ("self is not defined" otherwise). All network
state stays in main; the renderer gets snapshots and events over typed IPC:

- invoke channels return `{ success, data } | { success, error }` — thrown
  errors never cross the bridge raw
- push channels (`network:status-changed`, `network:remote-tracks-changed`,
  `network:buffering`, `library:*`) keep the UI live without polling

### Why a custom `media://` protocol

The renderer never sees filesystem paths. `media://track/<id>`,
`media://cover/<id>` and `media://remote/<contentHash>` are resolved in main
against the DB / remote cache and streamed via `net.fetch`. This keeps
`webSecurity` fully on and gives Howler a fetchable, CSP-clean origin.

## Content addressing

A track's identity is the SHA-256 of its bytes.

- **Dedup**: two peers ripping the same CD produce the same hash — the network
  sees one track with two sources.
- **Integrity**: a completed download is re-hashed; mismatch → discarded.
- **No paths on the wire**: gossip carries `{ contentHash, tags… }` only.

## Metadata flow

1. On start / library change / every 60s, a peer publishes its full library as
   `announce` pages (≤500 tracks each) on GossipSub.
2. Receivers zod-validate every message (size caps, hash regex) and update the
   peer tracker: `contentHash → Set<peerId>` plus a metadata cache.
3. An announce is a *snapshot*: tracks a peer stops announcing are dropped.
   A disconnect drops all of that peer's claims; tracks with zero holders
   disappear from the UI.
4. Every change rebuilds the remote half of the FlexSearch index.

## Streaming flow

```
UI dbl-click [NET] track
  → IPC network:play-remote(contentHash)
    → pick peers that announced the hash (shuffled)
    → fetch chunk 0..n  (rotating through peers on failure)
    → write .part file at offset  →  progress events to UI
    → SHA-256 verify → rename into remote-cache/
  ← media://remote/<hash>
  → Howler plays it like any local file (EQ, viz, seek all work)
```

Chunks are 256KB. The transfer protocol is two length-prefixed frames per
request (JSON header, raw bytes) — see [docs/PROTOCOL.md](docs/PROTOCOL.md).
Upload/download byte counts are batched into SQLite (`transfer_stats`) and
surface in the UI as the seed ratio.

## Renderer audio graph

Howler decodes via Web Audio. We rewire its master gain once, on first load:

```
Howler.masterGain → preamp gain → 10 × peaking BiquadFilter (60Hz…16kHz)
                  → AnalyserNode → destination
```

The analyser feeds the oscilloscope/spectrum canvas; the filters implement the
Winamp EQ (±12 dB, presets). Playback position is polled outside the state
store to keep re-renders at zero while playing.

## Storage

| Table | Purpose |
|-------|---------|
| `tracks` | Local library: tags, path, contentHash, mtime/size for change detection |
| `watched_folders` | Roots for scanner + watcher |
| `play_history` | Local listening log |
| `transfer_stats` | Lifetime uploaded/downloaded bytes |
| `peers` | Last-seen record of peers we've gossiped with |

Migrations are versioned via SQLite `user_version`. Cover art and the remote
track cache live under Electron's `userData` directory; a persisted Ed25519
key (`peer-key`) keeps the PeerId stable across restarts.

## Trust model

Friends-only network, but inputs are still validated: every gossip message and
protocol frame passes zod schemas with size limits; downloads must hash-match;
peers can't name local files or influence paths. What's *not* attempted:
private libraries (anyone on the network can browse/fetch), transport-level
authorization, or Sybil resistance — the network is as private as its weakest
bootstrap/mDNS reachability.
