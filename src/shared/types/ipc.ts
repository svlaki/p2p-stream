import type { Track } from './track'
import type { ScanProgress, WatchedFolder } from './library'
import type {
  BufferingState,
  NetworkStatus,
  PeerInfo,
  RemoteTrack,
  SearchResultItem
} from './network'

export const IpcChannels = {
  // renderer -> main (invoke)
  libraryAddFolder: 'library:add-folder',
  libraryRemoveFolder: 'library:remove-folder',
  libraryGetFolders: 'library:get-folders',
  libraryGetTracks: 'library:get-tracks',
  libraryRescanFolder: 'library:rescan-folder',
  playerRecordPlay: 'player:record-play',
  networkGetStatus: 'network:get-status',
  networkGetPeers: 'network:get-peers',
  networkGetRemoteTracks: 'network:get-remote-tracks',
  networkPlayRemote: 'network:play-remote',
  searchQuery: 'search:query',
  // main -> renderer (events)
  libraryScanProgress: 'library:scan-progress',
  libraryChanged: 'library:changed',
  networkStatusChanged: 'network:status-changed',
  networkRemoteTracksChanged: 'network:remote-tracks-changed',
  networkBuffering: 'network:buffering'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

export type IpcResult<T> = { success: true; data: T } | { success: false; error: string }

/** Payload map for main -> renderer events. */
export interface IpcEventPayloads {
  [IpcChannels.libraryScanProgress]: ScanProgress
  [IpcChannels.libraryChanged]: { reason: 'scan' | 'watcher' | 'folder-removed' }
  [IpcChannels.networkStatusChanged]: NetworkStatus
  [IpcChannels.networkRemoteTracksChanged]: RemoteTrack[]
  [IpcChannels.networkBuffering]: BufferingState
}

/** Return-type map for renderer -> main invocations. */
export interface IpcInvokeResults {
  [IpcChannels.libraryAddFolder]: WatchedFolder | null
  [IpcChannels.libraryRemoveFolder]: void
  [IpcChannels.libraryGetFolders]: WatchedFolder[]
  [IpcChannels.libraryGetTracks]: Track[]
  [IpcChannels.libraryRescanFolder]: void
  [IpcChannels.playerRecordPlay]: void
  [IpcChannels.networkGetStatus]: NetworkStatus
  [IpcChannels.networkGetPeers]: PeerInfo[]
  [IpcChannels.networkGetRemoteTracks]: RemoteTrack[]
  [IpcChannels.networkPlayRemote]: { url: string }
  [IpcChannels.searchQuery]: SearchResultItem[]
}
