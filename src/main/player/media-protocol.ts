import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import { MEDIA_PROTOCOL } from '@shared/constants'
import { createLogger } from '@shared/utils/logger'
import { getTrackById } from '../db/repositories/track.repository'
import { resolveRemotePath } from './audio-stream'

const log = createLogger('media-protocol')

/**
 * Must run before app.whenReady(): declares media:// as a stream-capable,
 * fetch-friendly scheme so <audio>/Howler can consume it.
 */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEDIA_PROTOCOL,
      privileges: {
        standard: true,
        secure: true,
        stream: true,
        supportFetchAPI: true,
        corsEnabled: true,
        bypassCSP: true
      }
    }
  ])
}

/**
 * Serves `media://track/<id>` (audio file) and `media://cover/<id>` (album art)
 * to the renderer. The renderer never sees raw file paths.
 */
export function registerMediaProtocolHandler(): void {
  protocol.handle(MEDIA_PROTOCOL, async (request) => {
    const url = new URL(request.url)
    const kind = url.host
    const id = url.pathname.replace(/^\//, '')

    if (kind === 'remote') {
      const remotePath = resolveRemotePath(id)
      if (remotePath) {
        return net.fetch(pathToFileURL(remotePath).toString())
      }
      log.warn(`media request for unfetched remote track ${id}`)
      return new Response('Not found', { status: 404 })
    }

    const track = getTrackById(id)

    if (!track) {
      log.warn(`media request for unknown track ${id}`)
      return new Response('Not found', { status: 404 })
    }

    if (kind === 'track') {
      return net.fetch(pathToFileURL(track.filePath).toString())
    }
    if (kind === 'cover' && track.coverPath) {
      return net.fetch(pathToFileURL(track.coverPath).toString())
    }
    return new Response('Not found', { status: 404 })
  })
}
