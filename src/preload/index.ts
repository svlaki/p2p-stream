import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannels, type IpcEventPayloads, type IpcResult } from '@shared/types/ipc'
import type { Track } from '@shared/types/track'
import type { WatchedFolder } from '@shared/types/library'
import type {
  NetworkStatus,
  PeerInfo,
  RemoteTrack,
  SearchResultItem
} from '@shared/types/network'

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  const result = (await ipcRenderer.invoke(channel, ...args)) as IpcResult<T>
  if (!result.success) {
    throw new Error(result.error)
  }
  return result.data
}

function on<C extends keyof IpcEventPayloads>(
  channel: C,
  listener: (payload: IpcEventPayloads[C]) => void
): () => void {
  const wrapped = (_event: Electron.IpcRendererEvent, payload: IpcEventPayloads[C]): void =>
    listener(payload)
  ipcRenderer.on(channel, wrapped)
  return () => ipcRenderer.removeListener(channel, wrapped)
}

const api = {
  library: {
    addFolder: (): Promise<WatchedFolder | null> => invoke(IpcChannels.libraryAddFolder),
    removeFolder: (folderId: string): Promise<void> =>
      invoke(IpcChannels.libraryRemoveFolder, folderId),
    getFolders: (): Promise<WatchedFolder[]> => invoke(IpcChannels.libraryGetFolders),
    getTracks: (): Promise<Track[]> => invoke(IpcChannels.libraryGetTracks),
    rescanFolder: (folderId: string): Promise<void> =>
      invoke(IpcChannels.libraryRescanFolder, folderId),
    onScanProgress: (listener: (payload: IpcEventPayloads['library:scan-progress']) => void) =>
      on(IpcChannels.libraryScanProgress, listener),
    onLibraryChanged: (listener: (payload: IpcEventPayloads['library:changed']) => void) =>
      on(IpcChannels.libraryChanged, listener)
  },
  player: {
    recordPlay: (trackId: string): Promise<void> =>
      invoke(IpcChannels.playerRecordPlay, { trackId })
  },
  network: {
    getStatus: (): Promise<NetworkStatus> => invoke(IpcChannels.networkGetStatus),
    getPeers: (): Promise<PeerInfo[]> => invoke(IpcChannels.networkGetPeers),
    getRemoteTracks: (): Promise<RemoteTrack[]> => invoke(IpcChannels.networkGetRemoteTracks),
    playRemote: (contentHash: string): Promise<{ url: string }> =>
      invoke(IpcChannels.networkPlayRemote, contentHash),
    onStatusChanged: (listener: (payload: IpcEventPayloads['network:status-changed']) => void) =>
      on(IpcChannels.networkStatusChanged, listener),
    onRemoteTracksChanged: (
      listener: (payload: IpcEventPayloads['network:remote-tracks-changed']) => void
    ) => on(IpcChannels.networkRemoteTracksChanged, listener),
    onBuffering: (listener: (payload: IpcEventPayloads['network:buffering']) => void) =>
      on(IpcChannels.networkBuffering, listener)
  },
  search: {
    query: (query: string, limit = 50): Promise<SearchResultItem[]> =>
      invoke(IpcChannels.searchQuery, { query, limit })
  }
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
