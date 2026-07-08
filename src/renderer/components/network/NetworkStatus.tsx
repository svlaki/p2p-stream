import { useState } from 'react'
import { useNetworkStore } from '@renderer/state/network.store'
import { WinampWindow } from '@renderer/components/shared/WinampWindow'
import { WinampButton } from '@renderer/components/shared/WinampButton'
import { SeedRatio } from './SeedRatio'
import { PeerList } from './PeerList'

export function NetworkStatus(): JSX.Element {
  const status = useNetworkStore((state) => state.status)
  const remoteCount = useNetworkStore((state) => state.remoteTracks.length)
  const [showPeers, setShowPeers] = useState(false)

  const running = status?.running ?? false
  const peerCount = status?.connectedPeers ?? 0

  return (
    <WinampWindow title="NETWORK">
      <div className="net-body">
        <div className="net-status-line">
          <span className={`net-led ${running ? (peerCount > 0 ? 'on' : 'idle') : 'off'}`} />
          <span className="net-text">
            {running
              ? `${peerCount} PEER${peerCount === 1 ? '' : 'S'} / ${remoteCount} NET TRACKS`
              : 'OFFLINE'}
          </span>
          <SeedRatio />
          <WinampButton lit={showPeers} onClick={() => setShowPeers((value) => !value)}>
            PEERS
          </WinampButton>
        </div>
        {showPeers && <PeerList ownPeerId={status?.peerId ?? null} />}
      </div>
    </WinampWindow>
  )
}
