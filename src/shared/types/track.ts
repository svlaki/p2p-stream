export interface Track {
  id: string
  /** SHA-256 of the file contents — the P2P content address. */
  contentHash: string
  filePath: string
  folderId: string
  title: string
  artist: string
  album: string
  albumArtist: string | null
  genre: string | null
  year: number | null
  trackNo: number | null
  discNo: number | null
  durationSec: number
  bitrateKbps: number | null
  sampleRateHz: number | null
  channels: number | null
  codec: string | null
  fileSizeBytes: number
  fileMtimeMs: number
  /** Absolute path of the extracted cover art image, if any. */
  coverPath: string | null
  addedAt: string
  updatedAt: string
}

export interface TrackInput {
  contentHash: string
  filePath: string
  folderId: string
  title: string
  artist: string
  album: string
  albumArtist: string | null
  genre: string | null
  year: number | null
  trackNo: number | null
  discNo: number | null
  durationSec: number
  bitrateKbps: number | null
  sampleRateHz: number | null
  channels: number | null
  codec: string | null
  fileSizeBytes: number
  fileMtimeMs: number
  coverPath: string | null
}
