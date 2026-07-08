import { usePlayerStore } from '@renderer/state/player.store'
import { WinampSlider } from '@renderer/components/shared/WinampSlider'

export function BalanceSlider(): JSX.Element {
  const balance = usePlayerStore((state) => state.balance)
  const setBalance = usePlayerStore((state) => state.setBalance)

  return (
    <div className="mixer-row" style={{ width: 130 }}>
      <span>BAL</span>
      <WinampSlider
        orientation="horizontal"
        value={(balance + 1) / 2}
        onInput={(value) => setBalance(value * 2 - 1)}
        onCommit={(value) => {
          // Snap to center when close, like the real thing.
          const mapped = value * 2 - 1
          if (Math.abs(mapped) < 0.12) {
            setBalance(0)
          }
        }}
        style={{ flex: 1, height: 14 }}
        title={`Balance ${balance === 0 ? 'center' : balance < 0 ? 'left' : 'right'}`}
      />
    </div>
  )
}
