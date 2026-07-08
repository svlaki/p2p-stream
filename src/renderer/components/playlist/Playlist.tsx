import { useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { QueueTrack } from '@shared/types/player'
import { useLibraryStore } from '@renderer/state/library.store'
import { useNetworkStore } from '@renderer/state/network.store'
import { usePlayerStore, useCurrentTrack } from '@renderer/state/player.store'
import { useSearch } from '@renderer/hooks/use-search'
import { trackToQueueTrack, remoteToQueueTrack } from '@renderer/state/queue-utils'
import { WinampWindow } from '@renderer/components/shared/WinampWindow'
import { PlaylistRow } from './PlaylistRow'
import { PlaylistControls } from './PlaylistControls'
import { SearchBar } from './SearchBar'
import { FolderPicker } from '@renderer/components/library/FolderPicker'
import { ImportProgress } from '@renderer/components/library/ImportProgress'

const ROW_HEIGHT = 18

export function Playlist(): JSX.Element {
  const tracks = useLibraryStore((state) => state.tracks)
  const remoteTracks = useNetworkStore((state) => state.remoteTracks)
  const selectedTrackId = useLibraryStore((state) => state.selectedTrackId)
  const selectTrack = useLibraryStore((state) => state.selectTrack)
  const playQueue = usePlayerStore((state) => state.playQueue)
  const currentTrack = useCurrentTrack()
  const [showFolders, setShowFolders] = useState(false)
  const { query, setQuery, results, active: searchActive } = useSearch()

  const allEntries = useMemo(() => {
    const localHashes = new Set(tracks.map((track) => track.contentHash))
    const local = tracks.map(trackToQueueTrack)
    const remote = remoteTracks
      .filter((track) => !localHashes.has(track.contentHash))
      .map(remoteToQueueTrack)
    return [...local, ...remote]
  }, [tracks, remoteTracks])

  const entries = useMemo(() => {
    if (!searchActive) {
      return allEntries
    }
    const byId = new Map(allEntries.map((entry) => [entry.id, entry]))
    return results
      .map((result) => byId.get(`${result.source}:${result.id}`))
      .filter((entry): entry is QueueTrack => entry !== undefined)
  }, [allEntries, results, searchActive])

  const scrollRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20
  })

  const handlePlay = (index: number): void => {
    playQueue(entries, index)
  }

  return (
    <WinampWindow title="PLAYLIST" className="playlist-window">
      <SearchBar query={query} onQueryChange={setQuery} />
      <div className="playlist-body wa-bevel-in" ref={scrollRef}>
        {entries.length === 0 ? (
          <div className="playlist-empty">
            {searchActive ? (
              'no matches'
            ) : (
              <>
                playlist is empty
                <br />
                [ADD DIR] to import your music
              </>
            )}
          </div>
        ) : (
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {virtualizer.getVirtualItems().map((row) => {
              const entry = entries[row.index]
              return (
                <div
                  key={entry.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    transform: `translateY(${row.start}px)`
                  }}
                >
                  <PlaylistRow
                    track={entry}
                    index={row.index}
                    selected={entry.id === selectedTrackId}
                    current={entry.id === currentTrack?.id}
                    onSelect={selectTrack}
                    onPlay={handlePlay}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
      <ImportProgress />
      {showFolders && <FolderPicker />}
      <PlaylistControls
        showFolders={showFolders}
        onToggleFolders={() => setShowFolders((value) => !value)}
        remoteCount={allEntries.length - tracks.length}
      />
    </WinampWindow>
  )
}
