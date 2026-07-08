import type { QueueTrack } from '@shared/types/player'
import { formatDuration } from '@shared/utils/format'

interface LcdDisplayProps {
  positionSec: number
  track: QueueTrack | null
  paused: boolean
}

export function LcdDisplay({ positionSec, track, paused }: LcdDisplayProps): JSX.Element {
  const time = formatDuration(positionSec)
  return (
    <div className="lcd-panel wa-bevel-in">
      <div className="lcd-time" style={{ opacity: paused ? 0.45 : 1 }}>
        {time}
      </div>
      <div className="lcd-meta">
        <span>
          {track?.bitrateKbps ?? '--'}
          <span className="dim"> kbps</span>
        </span>
        <span>
          {track?.sampleRateHz ? Math.round(track.sampleRateHz / 1000) : '--'}
          <span className="dim"> khz</span>
        </span>
        <span className={track && (track.channels ?? 0) >= 2 ? '' : 'dim'}>stereo</span>
      </div>
    </div>
  )
}
