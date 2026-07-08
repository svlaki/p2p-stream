import { useEffect, useState } from 'react'
import { usePlayerStore } from '@renderer/state/player.store'
import { getPosition } from '@renderer/audio/howl-controller'

/**
 * Polls the playback position while playing. Kept out of the zustand store so
 * position ticks don't rerender every subscriber 4x a second.
 */
export function usePlaybackPosition(): number {
  const status = usePlayerStore((state) => state.status)
  const currentIndex = usePlayerStore((state) => state.currentIndex)
  const [position, setPosition] = useState(0)

  useEffect(() => {
    if (status === 'stopped') {
      setPosition(0)
      return
    }
    setPosition(getPosition())
    if (status !== 'playing') {
      return
    }
    const interval = setInterval(() => setPosition(getPosition()), 250)
    return () => clearInterval(interval)
  }, [status, currentIndex])

  return position
}
