import { app, BrowserWindow, shell } from 'electron'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Allow a second instance with its own profile for P2P testing:
// MUSIC_APP_USERDATA=/tmp/peer-b npm run dev
if (process.env.MUSIC_APP_USERDATA) {
  app.setPath('userData', process.env.MUSIC_APP_USERDATA)
}
import { createLogger, describeError } from '@shared/utils/logger'
import { initDatabase, closeDatabase } from './db/database'
import { registerLibraryIpc, resumeLibrary } from './ipc/library.ipc'
import { registerPlayerIpc } from './ipc/player.ipc'
import { registerNetworkIpc, startNetworking } from './ipc/network.ipc'
import { registerSearchIpc } from './ipc/search.ipc'
import { stopNetwork } from './network/node'
import { registerMediaScheme, registerMediaProtocolHandler } from './player/media-protocol'
import { stopAllWatchers } from './library/watcher'

const log = createLogger('main')

registerMediaScheme()

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 620,
    height: 760,
    minWidth: 560,
    minHeight: 620,
    backgroundColor: '#1a1a1f',
    title: 'music-app',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  window.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}

app
  .whenReady()
  .then(() => {
    initDatabase()
    registerMediaProtocolHandler()

    const window = createWindow()
    registerLibraryIpc(window)
    registerPlayerIpc()
    registerNetworkIpc(window)
    registerSearchIpc()
    resumeLibrary(window)
    startNetworking(window)

    // Test hook: MUSIC_APP_AUTOFETCH=<contentHash> downloads a remote track
    // shortly after startup so P2P streaming can be verified without UI input.
    if (process.env.MUSIC_APP_AUTOFETCH) {
      const contentHash = process.env.MUSIC_APP_AUTOFETCH
      setTimeout(() => {
        import('./player/audio-stream')
          .then(({ ensureRemoteTrack }) =>
            ensureRemoteTrack(contentHash, (state) => log.info(`autofetch: ${state.phase}`, state))
          )
          .then((path) => log.info(`autofetch complete: ${path}`))
          .catch((error) => log.error(`autofetch failed: ${describeError(error)}`))
      }, 10_000)
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })
  .catch((error) => {
    log.error(`failed to start: ${describeError(error)}`)
    app.quit()
  })

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  void stopAllWatchers()
  void stopNetwork()
  closeDatabase()
})
