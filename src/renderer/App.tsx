import { useLibraryInit } from '@renderer/hooks/use-library'
import { useNetworkInit } from '@renderer/hooks/use-network'
import { MainPlayer } from '@renderer/components/player/MainPlayer'
import { Equalizer } from '@renderer/components/equalizer/Equalizer'
import { NetworkStatus } from '@renderer/components/network/NetworkStatus'
import { Playlist } from '@renderer/components/playlist/Playlist'

export default function App(): JSX.Element {
  useLibraryInit()
  useNetworkInit()

  return (
    <div className="app-shell">
      <MainPlayer />
      <Equalizer />
      <NetworkStatus />
      <Playlist />
    </div>
  )
}
