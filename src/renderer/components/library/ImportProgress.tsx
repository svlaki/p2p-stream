import { useLibraryStore } from '@renderer/state/library.store'

export function ImportProgress(): JSX.Element | null {
  const scans = useLibraryStore((state) => state.scans)
  const active = Object.values(scans).filter(
    (scan) => scan.phase === 'enumerating' || scan.phase === 'importing'
  )
  if (active.length === 0) {
    return null
  }

  return (
    <>
      {active.map((scan) => {
        const fraction = scan.totalFiles > 0 ? scan.processedFiles / scan.totalFiles : 0
        const fileName = scan.currentFile?.split('/').pop() ?? ''
        return (
          <div className="scan-progress" key={scan.folderId}>
            <span>
              {scan.phase === 'enumerating'
                ? `SCANNING ${scan.folderPath}...`
                : `IMPORTING ${scan.processedFiles}/${scan.totalFiles}`}
            </span>
            {scan.phase === 'importing' && (
              <>
                <span className="scan-file">{fileName}</span>
                <div className="scan-progress-bar">
                  <div
                    className="scan-progress-bar-fill"
                    style={{ width: `${Math.round(fraction * 100)}%` }}
                  />
                </div>
              </>
            )}
          </div>
        )
      })}
    </>
  )
}
