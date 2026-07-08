import type { QueueTrack } from '@shared/types/player'
import { formatDuration, formatTrackTitle } from '@shared/utils/format'

interface PlaylistRowProps {
  track: QueueTrack
  index: number
  selected: boolean
  current: boolean
  onSelect: (trackId: string) => void
  onPlay: (index: number) => void
}

export function PlaylistRow({
  track,
  index,
  selected,
  current,
  onSelect,
  onPlay
}: PlaylistRowProps): JSX.Element {
  const classes = [
    'playlist-row',
    selected ? 'selected' : '',
    current ? 'current' : '',
    track.source === 'remote' ? 'remote' : ''
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div
      className={classes}
      onClick={() => onSelect(track.id)}
      onDoubleClick={() => onPlay(index)}
    >
      <span className="row-title">
        {index + 1}. {formatTrackTitle(track.artist, track.title)}
        {track.source === 'remote' && <span className="net-badge"> [NET]</span>}
      </span>
      <span>{formatDuration(track.durationSec)}</span>
    </div>
  )
}
