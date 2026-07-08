import { z } from 'zod'

const contentHashSchema = z.string().regex(/^[0-9a-f]{64}$/)

export const remoteTrackMetaSchema = z.object({
  contentHash: contentHashSchema,
  title: z.string().min(1).max(500),
  artist: z.string().min(1).max(500),
  album: z.string().min(1).max(500),
  durationSec: z.number().min(0).max(24 * 60 * 60),
  fileSizeBytes: z
    .number()
    .int()
    .min(0)
    .max(4 * 1024 * 1024 * 1024),
  bitrateKbps: z.number().min(0).nullable(),
  codec: z.string().max(64).nullable(),
  fileExt: z.string().regex(/^[a-z0-9]{1,8}$/)
})

/** GossipSub announce message: a peer advertising (a page of) its library. */
export const gossipAnnounceSchema = z.object({
  type: z.literal('announce'),
  tracks: z.array(remoteTrackMetaSchema).max(500)
})

export type GossipAnnounce = z.infer<typeof gossipAnnounceSchema>

/** Chunk protocol request (length-prefixed JSON). */
export const chunkRequestSchema = z.object({
  contentHash: contentHashSchema,
  chunkIndex: z.number().int().min(0)
})

export type ChunkRequest = z.infer<typeof chunkRequestSchema>

/** Chunk protocol response header (length-prefixed JSON; data follows as a second frame). */
export const chunkResponseHeaderSchema = z.object({
  found: z.boolean(),
  totalChunks: z.number().int().min(0),
  chunkSizeBytes: z.number().int().min(0)
})

export type ChunkResponseHeader = z.infer<typeof chunkResponseHeaderSchema>

export const searchQuerySchema = z.object({
  query: z.string().min(1).max(200),
  limit: z.number().int().min(1).max(100).default(50)
})
