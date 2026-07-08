import { useEffect, useRef } from 'react'
import { useLibraryStore } from '@renderer/state/library.store'

/**
 * Bootstraps the library: initial fetch + IPC event subscriptions.
 * Mount exactly once at the app root.
 */
export function useLibraryInit(): void {
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const { refresh, handleScanProgress } = useLibraryStore.getState()
    void refresh()

    const unsubscribeProgress = window.api.library.onScanProgress(handleScanProgress)
    const unsubscribeChanged = window.api.library.onLibraryChanged(() => {
      // Coalesce bursts of change events (watcher, scan completion) into one refresh.
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current)
      }
      refreshTimer.current = setTimeout(() => {
        void useLibraryStore.getState().refresh()
      }, 300)
    })

    return () => {
      unsubscribeProgress()
      unsubscribeChanged()
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current)
      }
    }
  }, [])
}
