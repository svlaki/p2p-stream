import type { BrowserWindow } from 'electron'
import { z } from 'zod'
import { IpcChannels } from '@shared/types/ipc'
import { MEDIA_PROTOCOL } from '@shared/constants'
import { createLogger, describeError } from '@shared/utils/logger'
import { handleIpc } from './ipc-util'
import { startNetwork, getNetworkStatus, type NetworkEvents } from '../network/node'
import { getActivePeers, getRemoteTracks } from '../network/services/peer-tracker'
import { ensureRemoteTrack } from '../player/audio-stream'
import { rebuildRemoteIndex } from '../search/search-index'

const log = createLogger('ipc:network')

const contentHashSchema = z.string().regex(/^[0-9a-f]{64}$/)

function sendToWindow(window: BrowserWindow, channel: string, payload: unknown): void {
  if (!window.isDestroyed()) {
    window.webContents.send(channel, payload)
  }
}

export function registerNetworkIpc(window: BrowserWindow): void {
  handleIpc(IpcChannels.networkGetStatus, () => getNetworkStatus())

  handleIpc(IpcChannels.networkGetPeers, () => getActivePeers())

  handleIpc(IpcChannels.networkGetRemoteTracks, () => getRemoteTracks())

  handleIpc(IpcChannels.networkPlayRemote, async (rawHash) => {
    const contentHash = contentHashSchema.parse(rawHash)
    await ensureRemoteTrack(contentHash, (state) =>
      sendToWindow(window, IpcChannels.networkBuffering, state)
    )
    return { url: `${MEDIA_PROTOCOL}://remote/${contentHash}` }
  })
}

/** Start libp2p and forward network events to the renderer. Non-fatal on failure. */
export function startNetworking(window: BrowserWindow): void {
  const events: NetworkEvents = {
    onStatusChanged: () =>
      sendToWindow(window, IpcChannels.networkStatusChanged, getNetworkStatus()),
    onRemoteTracksChanged: () => {
      const remoteTracks = getRemoteTracks()
      rebuildRemoteIndex(remoteTracks)
      sendToWindow(window, IpcChannels.networkRemoteTracksChanged, remoteTracks)
      sendToWindow(window, IpcChannels.networkStatusChanged, getNetworkStatus())
    }
  }

  startNetwork(events)
    .then(() => sendToWindow(window, IpcChannels.networkStatusChanged, getNetworkStatus()))
    .catch((error) => {
      log.error(`failed to start network: ${describeError(error)}`)
    })
}
