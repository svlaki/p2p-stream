import { useEffect } from 'react'
import { useNetworkStore } from '@renderer/state/network.store'
import { usePlayerStore } from '@renderer/state/player.store'

/**
 * Bootstraps network state: initial fetch + IPC event subscriptions.
 * Mount exactly once at the app root.
 */
export function useNetworkInit(): void {
  useEffect(() => {
    const { refresh, setStatus, setRemoteTracks } = useNetworkStore.getState()
    void refresh()

    const unsubscribeStatus = window.api.network.onStatusChanged(setStatus)
    const unsubscribeTracks = window.api.network.onRemoteTracksChanged(setRemoteTracks)
    const unsubscribeBuffering = window.api.network.onBuffering((state) => {
      usePlayerStore.getState().setBuffering(state)
    })

    return () => {
      unsubscribeStatus()
      unsubscribeTracks()
      unsubscribeBuffering()
    }
  }, [])
}
