import { app } from 'electron'
import { basename, extname, join } from 'node:path'
import { mkdir, writeFile, access } from 'node:fs/promises'
import { parseFile, type IAudioMetadata } from 'music-metadata'
import { createLogger, describeError } from '@shared/utils/logger'

const log = createLogger('library:metadata')

export interface ExtractedMetadata {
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
  coverPath: string | null
}

function coversDir(): string {
  return join(app.getPath('userData'), 'covers')
}

function coverExtension(mimeType: string | undefined): string {
  if (mimeType?.includes('png')) {
    return '.png'
  }
  return '.jpg'
}

async function saveCover(metadata: IAudioMetadata, contentHash: string): Promise<string | null> {
  const picture = metadata.common.picture?.[0]
  if (!picture) {
    return null
  }
  const dir = coversDir()
  const coverPath = join(dir, `${contentHash}${coverExtension(picture.format)}`)
  try {
    await access(coverPath)
    return coverPath
  } catch {
    // not saved yet — fall through and write it
  }
  try {
    await mkdir(dir, { recursive: true })
    await writeFile(coverPath, Buffer.from(picture.data))
    return coverPath
  } catch (error) {
    log.warn(`failed to save cover for ${contentHash}: ${describeError(error)}`)
    return null
  }
}

export async function extractMetadata(
  filePath: string,
  contentHash: string
): Promise<ExtractedMetadata> {
  const metadata = await parseFile(filePath, { duration: true })
  const { common, format } = metadata
  const fallbackTitle = basename(filePath, extname(filePath))

  return {
    title: common.title?.trim() || fallbackTitle,
    artist: common.artist?.trim() || 'Unknown Artist',
    album: common.album?.trim() || 'Unknown Album',
    albumArtist: common.albumartist?.trim() ?? null,
    genre: common.genre?.[0] ?? null,
    year: common.year ?? null,
    trackNo: common.track.no ?? null,
    discNo: common.disk.no ?? null,
    durationSec: format.duration ?? 0,
    bitrateKbps: format.bitrate != null ? Math.round(format.bitrate / 1000) : null,
    sampleRateHz: format.sampleRate ?? null,
    channels: format.numberOfChannels ?? null,
    codec: format.codec ?? null,
    coverPath: await saveCover(metadata, contentHash)
  }
}
