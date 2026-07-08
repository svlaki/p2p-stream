import { z } from 'zod'

export const trackInputSchema = z.object({
  contentHash: z.string().regex(/^[0-9a-f]{64}$/, 'must be a SHA-256 hex digest'),
  filePath: z.string().min(1),
  folderId: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  album: z.string().min(1),
  albumArtist: z.string().nullable(),
  genre: z.string().nullable(),
  year: z.number().int().min(0).max(3000).nullable(),
  trackNo: z.number().int().min(0).nullable(),
  discNo: z.number().int().min(0).nullable(),
  durationSec: z.number().min(0),
  bitrateKbps: z.number().min(0).nullable(),
  sampleRateHz: z.number().min(0).nullable(),
  channels: z.number().int().min(0).nullable(),
  codec: z.string().nullable(),
  fileSizeBytes: z.number().int().min(0),
  fileMtimeMs: z.number().min(0),
  coverPath: z.string().nullable()
})

export type TrackInputSchema = z.infer<typeof trackInputSchema>
