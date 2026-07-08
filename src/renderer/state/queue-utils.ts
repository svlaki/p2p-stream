import { MEDIA_PROTOCOL } from '@shared/constants'
import type { Track } from '@shared/types/track'
import type { RemoteTrack } from '@shared/types/network'
import type { QueueTrack } from '@shared/types/player'

function fileExtension(filePath: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(filePath)
  return match ? match[1].toLowerCase() : 'mp3'
}

export function trackToQueueTrack(track: Track): QueueTrack {
  return {
    id: `local:${track.id}`,
    source: 'local',
    sourceId: track.id,
    contentHash: track.contentHash,
    title: track.title,
    artist: track.artist,
    album: track.album,
    durationSec: track.durationSec,
    bitrateKbps: track.bitrateKbps,
    sampleRateHz: track.sampleRateHz,
    channels: track.channels,
    fileExt: fileExtension(track.filePath)
  }
}

export function remoteToQueueTrack(remote: RemoteTrack): QueueTrack {
  return {
    id: `remote:${remote.contentHash}`,
    source: 'remote',
    sourceId: remote.contentHash,
    contentHash: remote.contentHash,
    title: remote.title,
    artist: remote.artist,
    album: remote.album,
    durationSec: remote.durationSec,
    bitrateKbps: remote.bitrateKbps,
    sampleRateHz: null,
    channels: null,
    fileExt: remote.fileExt
  }
}

/** URL for a local queue track (remote tracks get their URL from play-remote IPC). */
export function localMediaUrl(track: QueueTrack): string {
  return `${MEDIA_PROTOCOL}://track/${track.sourceId}`
}
