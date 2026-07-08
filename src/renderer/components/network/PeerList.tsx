import { useNetworkStore } from '@renderer/state/network.store'

interface PeerListProps {
  ownPeerId: string | null
}

function shortPeerId(peerId: string): string {
  return peerId.length > 16 ? `${peerId.slice(0, 8)}…${peerId.slice(-6)}` : peerId
}

export function PeerList({ ownPeerId }: PeerListProps): JSX.Element {
  const peers = useNetworkStore((state) => state.peers)

  return (
    <div className="peer-list wa-bevel-in">
      {ownPeerId && (
        <div className="peer-row own">
          <span>{shortPeerId(ownPeerId)}</span>
          <span>(you)</span>
        </div>
      )}
      {peers.length === 0 ? (
        <div className="peer-row">no peers announced yet</div>
      ) : (
        peers.map((peer) => (
          <div className="peer-row" key={peer.peerId} title={peer.peerId}>
            <span>{shortPeerId(peer.peerId)}</span>
            <span>{peer.trackCount} tracks</span>
          </div>
        ))
      )}
    </div>
  )
}
