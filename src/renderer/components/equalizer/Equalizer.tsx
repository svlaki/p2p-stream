import { EQ_BANDS, EQ_GAIN_RANGE_DB } from '@shared/constants'
import { usePlayerStore } from '@renderer/state/player.store'
import { WinampWindow } from '@renderer/components/shared/WinampWindow'
import { WinampButton } from '@renderer/components/shared/WinampButton'
import { WinampSlider } from '@renderer/components/shared/WinampSlider'

const BAND_LABELS = ['60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K']

const PRESETS: Record<string, number[]> = {
  FLAT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ROCK: [5, 3, -1, -2, -1, 2, 5, 7, 7, 7],
  POP: [-1, 3, 5, 5, 3, -1, -2, -2, -1, -1],
  JAZZ: [3, 2, 1, 2, -2, -2, 0, 1, 3, 4],
  CLASSICAL: [4, 3, 2, 0, 0, 0, -2, -2, -2, -4]
}

function dbToNorm(db: number): number {
  return (db + EQ_GAIN_RANGE_DB) / (2 * EQ_GAIN_RANGE_DB)
}

function normToDb(norm: number): number {
  return Math.round((norm * 2 * EQ_GAIN_RANGE_DB - EQ_GAIN_RANGE_DB) * 10) / 10
}

export function Equalizer(): JSX.Element {
  const eq = usePlayerStore((state) => state.eq)
  const { toggleEq, setEqBand, setPreamp, setEqBands } = usePlayerStore.getState()

  return (
    <WinampWindow title="EQUALIZER">
      <div className="eq-body">
        <div className="eq-controls">
          <WinampButton lit={eq.enabled} onClick={toggleEq}>
            ON
          </WinampButton>
          <select
            className="wa-button"
            value=""
            onChange={(event) => {
              const preset = PRESETS[event.target.value]
              if (preset) {
                setEqBands([...preset])
              }
            }}
          >
            <option value="" disabled>
              PRESETS
            </option>
            {Object.keys(PRESETS).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="eq-band">
          <WinampSlider
            orientation="vertical"
            className="eq-slider"
            value={dbToNorm(eq.preampDb)}
            onInput={(value) => setPreamp(normToDb(value))}
            title={`Preamp ${eq.preampDb} dB`}
          />
          <span className="eq-band-label">PREAMP</span>
        </div>
        <div className="eq-divider" />
        {EQ_BANDS.map((frequency, index) => (
          <div className="eq-band" key={frequency}>
            <WinampSlider
              orientation="vertical"
              className="eq-slider"
              value={dbToNorm(eq.bandsDb[index] ?? 0)}
              onInput={(value) => setEqBand(index, normToDb(value))}
              title={`${BAND_LABELS[index]} Hz: ${eq.bandsDb[index] ?? 0} dB`}
            />
            <span className="eq-band-label">{BAND_LABELS[index]}</span>
          </div>
        ))}
      </div>
    </WinampWindow>
  )
}
