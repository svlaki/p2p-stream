# Implementation Progress

Plan: `~/.claude/plans/lexical-whistling-avalanche.md` (P2P music app, Winamp UI)

## Status: all three phases implemented

- **Phase 1 (local player)** — done & verified: scanner → SQLite pipeline,
  watcher sync, Winamp UI (player/EQ/playlist), media:// streaming, Web Audio
  EQ + visualizer.
- **Phase 2 (P2P + search)** — done & verified with two live instances:
  mDNS/bootstrap discovery, GossipSub metadata sync both ways, chunk transfer
  (256KB, SHA-256 verified, byte-identical result), seed-ratio persistence,
  graceful peer death, FlexSearch over local+remote, remote playback path with
  buffering states, NETWORK panel + search bar UI.
- **Phase 3 (docs + packaging)** — done: README.md, ARCHITECTURE.md,
  docs/PROTOCOL.md, electron-builder config; `npm run dist:dir` produces a
  signed .app that boots (DB + libp2p verified inside the bundle).

## Not human-verified yet (needs ears/clicks)

- Audible playback (Howler + media:// + EQ + viz) — all plumbing verified,
  but nobody has *listened*
- UI interactions: ADD DIR dialog, seek, sliders, search-as-you-type,
  double-click a [NET] track streaming from a second machine

## Notable implementation notes

- libp2p **v3** (newer API than plan assumed): gossipsub moved to
  `@libp2p/gossipsub`, streams are `send()`/AsyncIterable (no sink/source),
  kad-dht requires `@libp2p/ping` service. Main process is ESM.
- `MUSIC_APP_USERDATA` env → second instance profile;
  `MUSIC_APP_BOOTSTRAP` env → bootstrap multiaddrs;
  `MUSIC_APP_AUTOFETCH=<hash>` env → dev hook that auto-downloads a remote
  track 10s after boot (used for automated P2P verification).
- Test data was cleaned from the default profile DB; scratch peers lived in
  the session scratchpad.
- No git repo initialized yet.

## Ideas / leftovers (optional polish)

- Buffer availability shading on the seek bar; per-peer transfer speed display
- Prefetch next queue track for gapless remote playback
- App icon for packaging; notarization config
- Playlist column sorting; cover-art display in UI (extracted & stored already)
