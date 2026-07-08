import { useNetworkStore } from '@renderer/state/network.store'
import { formatFileSize } from '@shared/utils/format'

export function SeedRatio(): JSX.Element {
  const status = useNetworkStore((state) => state.status)
  const uploaded = status?.uploadedBytes ?? 0
  const downloaded = status?.downloadedBytes ?? 0
  const ratio = downloaded > 0 ? (uploaded / downloaded).toFixed(2) : '∞'

  return (
    <span className="net-text net-ratio" title="Seed ratio (uploaded / downloaded)">
      UP {formatFileSize(uploaded)} / DN {formatFileSize(downloaded)} / R {uploaded === 0 && downloaded === 0 ? '-' : ratio}
    </span>
  )
}
