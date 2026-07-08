# Wire protocol

Two libp2p protocols on top of the standard stack (TCP or WebSocket transport,
noise encryption, yamux muxing). All JSON payloads are UTF-8 and validated
with zod on receipt; anything that fails validation is discarded.

## Identity

- PeerId: Ed25519, persisted at `userData/peer-key` (protobuf-marshalled)
- Track identity: lowercase hex SHA-256 of the file bytes (`contentHash`)

## 1. Metadata gossip — GossipSub topic `/music-app/metadata/1.0.0`

Signed messages (gossipsub `StrictSign`, sender = `from`). One message type:

```jsonc
{
  "type": "announce",
  "tracks": [
    {
      "contentHash": "7cd4fc84…d551c03",   // ^[0-9a-f]{64}$
      "title": "…",                         // 1..500 chars
      "artist": "…",
      "album": "…",
      "durationSec": 213.4,                 // 0..86400
      "fileSizeBytes": 352844,              // int, ≤ 4 GiB
      "bitrateKbps": 1411,                  // nullable
      "codec": "PCM",                       // nullable, ≤64 chars
      "fileExt": "wav"                      // ^[a-z0-9]{1,8}$, decode hint
    }
  ]
}
```

Semantics:

- A peer announces its **entire library**, paginated at ≤500 tracks per
  message, on startup, after any library change, on new peer connections
  (2s delayed), and every 60s as a heartbeat.
- Announces are snapshots: receivers replace that peer's previous claims.
  Hash not re-announced ⇒ that peer no longer has it.
- Peer disconnect ⇒ all its claims are dropped.
- No local ids or filesystem paths ever appear on the wire.

## 2. Chunk transfer — protocol `/music-app/chunk/1.0.0`

One request per stream. All frames are length-prefixed
(unsigned-varint, `it-length-prefixed` default).

**Request** — 1 frame, JSON:

```jsonc
{ "contentHash": "7cd4fc84…", "chunkIndex": 0 }   // chunkIndex ≥ 0
```

**Response** — 2 frames:

| frame | content |
|-------|---------|
| 1 | JSON header `{ "found": bool, "totalChunks": int, "chunkSizeBytes": int }` |
| 2 | raw chunk bytes (present when `found`; length must equal `chunkSizeBytes`) |

Chunking:

- `CHUNK_SIZE` = 262144 bytes (256 KiB)
- `totalChunks = ceil(fileSizeBytes / CHUNK_SIZE)`; last chunk is short
- chunk `i` covers byte range `[i·CHUNK_SIZE, min((i+1)·CHUNK_SIZE, size))`

Client behaviour:

- 15s dial/response timeout per request
- peers holding the hash are tried in random order; failures rotate to the
  next peer, chunk by chunk
- completed files are re-hashed; a digest mismatch discards the download
- served bytes count toward the sender's upload total, received bytes toward
  the receiver's download total (seed ratio)

Server behaviour:

- unknown hash → `{ found: false, totalChunks: 0, chunkSizeBytes: 0 }`
- out-of-range index → `{ found: false, totalChunks: n, chunkSizeBytes: 0 }`
- malformed request → stream abort

## Discovery

- **LAN**: mDNS (zero config)
- **WAN**: Kademlia DHT (`/music-app/kad/1.0.0`, server mode) seeded via
  optional bootstrap multiaddrs (`MUSIC_APP_BOOTSTRAP`, comma-separated)

## Versioning

Protocol ids carry semver (`…/1.0.0`). Breaking changes to frame layout or
message schemas bump the protocol id; peers on different majors simply don't
match protocols and ignore each other.
