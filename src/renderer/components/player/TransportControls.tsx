import { usePlayerStore } from '@renderer/state/player.store'
import { useLibraryStore } from '@renderer/state/library.store'
import { trackToQueueTrack } from '@renderer/state/queue-utils'
import { WinampButton } from '@renderer/components/shared/WinampButton'

export function TransportControls(): JSX.Element {
  const status = usePlayerStore((state) => state.status)
  const repeat = usePlayerStore((state) => state.repeat)
  const shuffle = usePlayerStore((state) => state.shuffle)
  const { togglePlayPause, stop, next, prev, cycleRepeat, toggleShuffle, playQueue } =
    usePlayerStore.getState()

  const handlePlay = (): void => {
    if (status === 'stopped') {
      const { tracks, selectedTrackId } = useLibraryStore.getState()
      if (tracks.length === 0) {
        return
      }
      const queue = tracks.map(trackToQueueTrack)
      const index = Math.max(
        0,
        queue.findIndex((track) => track.id === selectedTrackId)
      )
      playQueue(queue, index)
    } else if (status === 'paused') {
      togglePlayPause()
    }
  }

  return (
    <div className="transport">
      <WinampButton title="Previous" onClick={prev}>
        {'|◀◀'}
      </WinampButton>
      <WinampButton title="Play" lit={status === 'playing'} onClick={handlePlay}>
        {'▶'}
      </WinampButton>
      <WinampButton
        title="Pause"
        lit={status === 'paused'}
        onClick={() => status !== 'stopped' && togglePlayPause()}
      >
        {'❚❚'}
      </WinampButton>
      <WinampButton title="Stop" onClick={stop}>
        {'■'}
      </WinampButton>
      <WinampButton title="Next" onClick={next}>
        {'▶▶|'}
      </WinampButton>
      <span style={{ width: 8 }} />
      <WinampButton title="Shuffle" lit={shuffle} onClick={toggleShuffle}>
        SHUF
      </WinampButton>
      <WinampButton title={`Repeat: ${repeat}`} lit={repeat !== 'off'} onClick={cycleRepeat}>
        {repeat === 'one' ? 'REP 1' : 'REP'}
      </WinampButton>
    </div>
  )
}
