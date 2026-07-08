import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { NetworkStatus, PeerInfo, RemoteTrack } from '@shared/types/network'
import { createLogger, describeError } from '@shared/utils/logger'

const log = createLogger('network-store')

export interface NetworkStore {
  status: NetworkStatus | null
  peers: PeerInfo[]
  remoteTracks: RemoteTrack[]

  refresh: () => Promise<void>
  setStatus: (status: NetworkStatus) => void
  setRemoteTracks: (tracks: RemoteTrack[]) => void
}

export const useNetworkStore = create<NetworkStore>()(
  immer((set) => ({
    status: null,
    peers: [],
    remoteTracks: [],

    refresh: async () => {
      try {
        const [status, peers, remoteTracks] = await Promise.all([
          window.api.network.getStatus(),
          window.api.network.getPeers(),
          window.api.network.getRemoteTracks()
        ])
        set((state) => {
          state.status = status
          state.peers = peers
          state.remoteTracks = remoteTracks
        })
      } catch (error) {
        log.warn(`network refresh failed: ${describeError(error)}`)
      }
    },

    setStatus: (status) => {
      set((state) => {
        state.status = status
      })
      void window.api.network.getPeers().then((peers) => {
        set((state) => {
          state.peers = peers
        })
      })
    },

    setRemoteTracks: (tracks) => {
      set((state) => {
        state.remoteTracks = tracks
      })
    }
  }))
)
