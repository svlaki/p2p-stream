import { useState } from 'react'
import { formatDuration, formatTrackTitle } from '@shared/utils/format'
import { usePlayerStore, useCurrentTrack } from '@renderer/state/player.store'
import { usePlaybackPosition } from '@renderer/hooks/use-player'
import { WinampWindow } from '@renderer/components/shared/WinampWindow'
import { WinampSlider } from '@renderer/components/shared/WinampSlider'
import { LcdDisplay } from './LcdDisplay'
import { Marquee } from './Marquee'
import { TransportControls } from './TransportControls'
import { VolumeSlider } from './VolumeSlider'
import { BalanceSlider } from './BalanceSlider'
import { Visualization } from './Visualization'

export function MainPlayer(): JSX.Element {
  const track = useCurrentTrack()
  const status = usePlayerStore((state) => state.status)
  const durationSec = usePlayerStore((state) => state.durationSec)
  const currentIndex = usePlayerStore((state) => state.currentIndex)
  const errorMessage = usePlayerStore((state) => state.errorMessage)
  const seekToPosition = usePlayerStore((state) => state.seekTo)
  const position = usePlaybackPosition()
  const [dragValue, setDragValue] = useState<number | null>(null)

  const buffering = usePlayerStore((state) => state.buffering)

  const bufferingText =
    buffering?.phase === 'fetching'
      ? ` [BUFFERING ${buffering.receivedChunks}/${buffering.totalChunks}]`
      : ''
  const marqueeText = errorMessage
    ? `*** ${errorMessage} ***`
    : track
      ? `${currentIndex + 1}. ${formatTrackTitle(track.artist, track.title)} ` +
        `(${formatDuration(track.durationSec)})${track.source === 'remote' ? ' [NET]' : ''}${bufferingText}`
      : 'music-app :: it really whips the llama'

  const shownFraction =
    dragValue ?? (durationSec > 0 ? Math.min(1, position / durationSec) : 0)

  return (
    <WinampWindow title="MUSIC-APP">
      <div className="player-body">
        <div className="player-left">
          <LcdDisplay positionSec={position} track={track} paused={status === 'paused'} />
          <Visualization />
        </div>
        <div className="player-right">
          <Marquee text={marqueeText} />
          <div className="track-info-line wa-bevel-in">
            <span>{track ? formatDuration(position) : '-:--'}</span>
            <span>/</span>
            <span>{track ? formatDuration(durationSec) : '-:--'}</span>
            <span style={{ marginLeft: 'auto' }}>
              {status === 'playing'
                ? 'PLAYING'
                : status === 'paused'
                  ? 'PAUSED'
                  : status === 'buffering'
                    ? 'BUFFERING'
                    : 'STOPPED'}
            </span>
          </div>
          <div className="seek-row">
            <WinampSlider
              orientation="horizontal"
              value={shownFraction}
              onInput={(value) => setDragValue(value)}
              onCommit={(value) => {
                setDragValue(null)
                if (durationSec > 0) {
                  seekToPosition(value * durationSec)
                }
              }}
              style={{ height: 16 }}
              title="Seek"
            />
          </div>
          <TransportControls />
          <div className="mixer-row" style={{ gap: 14 }}>
            <VolumeSlider />
            <BalanceSlider />
          </div>
        </div>
      </div>
    </WinampWindow>
  )
}
