import { useLibraryStore } from '@renderer/state/library.store'
import { formatDuration } from '@shared/utils/format'
import { WinampButton } from '@renderer/components/shared/WinampButton'

interface PlaylistControlsProps {
  showFolders: boolean
  onToggleFolders: () => void
  remoteCount: number
}

export function PlaylistControls({
  showFolders,
  onToggleFolders,
  remoteCount
}: PlaylistControlsProps): JSX.Element {
  const tracks = useLibraryStore((state) => state.tracks)
  const errorMessage = useLibraryStore((state) => state.errorMessage)
  const { addFolder, clearError } = useLibraryStore.getState()

  const totalSec = tracks.reduce((sum, track) => sum + track.durationSec, 0)

  return (
    <div className="playlist-footer">
      <div style={{ display: 'flex', gap: 4 }}>
        <WinampButton onClick={() => void addFolder()}>ADD DIR</WinampButton>
        <WinampButton lit={showFolders} onClick={onToggleFolders}>
          DIRS
        </WinampButton>
      </div>
      <span className="playlist-footer-info">
        {errorMessage ? (
          <span style={{ color: '#ff5c5c', cursor: 'pointer' }} onClick={clearError}>
            {errorMessage} [x]
          </span>
        ) : (
          `${tracks.length} tracks / ${formatDuration(totalSec)}` +
          (remoteCount > 0 ? ` / +${remoteCount} net` : '')
        )}
      </span>
    </div>
  )
}
