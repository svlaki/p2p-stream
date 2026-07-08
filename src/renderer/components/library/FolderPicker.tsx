import { useLibraryStore } from '@renderer/state/library.store'
import { WinampButton } from '@renderer/components/shared/WinampButton'

export function FolderPicker(): JSX.Element {
  const folders = useLibraryStore((state) => state.folders)
  const { removeFolder, rescanFolder } = useLibraryStore.getState()

  return (
    <div className="folder-panel wa-bevel-in">
      {folders.length === 0 && <span className="folder-row">no watched folders</span>}
      {folders.map((folder) => (
        <div className="folder-row" key={folder.id}>
          <span className="folder-path" title={folder.path}>
            {folder.path} ({folder.trackCount})
          </span>
          <span style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <WinampButton title="Rescan folder" onClick={() => void rescanFolder(folder.id)}>
              RESCAN
            </WinampButton>
            <WinampButton title="Remove folder" onClick={() => void removeFolder(folder.id)}>
              X
            </WinampButton>
          </span>
        </div>
      ))}
    </div>
  )
}
