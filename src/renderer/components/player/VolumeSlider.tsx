import { usePlayerStore } from '@renderer/state/player.store'
import { WinampSlider } from '@renderer/components/shared/WinampSlider'

export function VolumeSlider(): JSX.Element {
  const volume = usePlayerStore((state) => state.volume)
  const setVolume = usePlayerStore((state) => state.setVolume)

  return (
    <div className="mixer-row" style={{ flex: 1 }}>
      <span>VOL</span>
      <WinampSlider
        orientation="horizontal"
        value={volume}
        onInput={setVolume}
        volumeFill
        style={{ flex: 1, height: 14 }}
        title={`Volume ${Math.round(volume * 100)}%`}
      />
    </div>
  )
}
