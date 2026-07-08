import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { EQ_BANDS } from '@shared/constants'
import type { PlaybackStatus, QueueTrack, RepeatMode } from '@shared/types/player'
import type { BufferingState } from '@shared/types/network'
import { createLogger, describeError } from '@shared/utils/logger'
import * as controller from '@renderer/audio/howl-controller'
import { applyEq } from '@renderer/audio/graph'
import { localMediaUrl } from './queue-utils'

const log = createLogger('player-store')

export interface EqState {
  enabled: boolean
  preampDb: number
  bandsDb: number[]
}

export interface PlayerStore {
  queue: QueueTrack[]
  currentIndex: number
  status: PlaybackStatus
  durationSec: number
  volume: number
  balance: number
  repeat: RepeatMode
  shuffle: boolean
  eq: EqState
  errorMessage: string | null
  buffering: BufferingState | null

  playQueue: (tracks: QueueTrack[], startIndex: number) => void
  togglePlayPause: () => void
  stop: () => void
  next: () => void
  prev: () => void
  handleTrackEnded: () => void
  seekTo: (positionSec: number) => void
  setVolume: (volume: number) => void
  setBalance: (balance: number) => void
  cycleRepeat: () => void
  toggleShuffle: () => void
  setEqBand: (index: number, gainDb: number) => void
  setPreamp: (gainDb: number) => void
  toggleEq: () => void
  setEqBands: (bandsDb: number[]) => void
  setBuffering: (state: BufferingState) => void
}

function nextIndex(
  queueLength: number,
  index: number,
  shuffle: boolean,
  repeat: RepeatMode
): number {
  if (queueLength === 0) {
    return -1
  }
  if (shuffle && queueLength > 1) {
    let candidate = index
    while (candidate === index) {
      candidate = Math.floor(Math.random() * queueLength)
    }
    return candidate
  }
  const following = index + 1
  if (following < queueLength) {
    return following
  }
  return repeat === 'all' ? 0 : -1
}

export const usePlayerStore = create<PlayerStore>()(
  immer((set, get) => {
    const beginPlayback = (track: QueueTrack, url: string): void => {
      controller.loadAndPlayUrl(url, track.fileExt, track.id, track.title, get().balance, {
        onLoad: (durationSec) => {
          const { eq } = get()
          applyEq(eq.bandsDb, eq.preampDb, eq.enabled)
          set((state) => {
            state.durationSec = durationSec
          })
        },
        onEnd: () => get().handleTrackEnded(),
        onError: (message) => {
          set((state) => {
            state.status = 'stopped'
            state.errorMessage = message
          })
        }
      })
      set((state) => {
        state.status = 'playing'
      })
      if (track.source === 'local') {
        window.api.player.recordPlay(track.sourceId).catch((error) => {
          log.warn(`failed to record play: ${describeError(error)}`)
        })
      }
    }

    const startTrack = (index: number): void => {
      const { queue } = get()
      const track = queue[index]
      if (!track) {
        return
      }
      controller.unload()
      set((state) => {
        state.currentIndex = index
        state.durationSec = track.durationSec
        state.errorMessage = null
        state.buffering = null
        state.status = track.source === 'remote' ? 'buffering' : 'playing'
      })
      controller.setGlobalVolume(get().volume)

      if (track.source === 'local') {
        beginPlayback(track, localMediaUrl(track))
        return
      }

      window.api.network
        .playRemote(track.contentHash)
        .then(({ url }) => {
          // Bail if the user moved on while we were buffering.
          const { queue: currentQueue, currentIndex } = get()
          if (currentQueue[currentIndex]?.id !== track.id) {
            return
          }
          beginPlayback(track, url)
        })
        .catch((error) => {
          set((state) => {
            state.status = 'stopped'
            state.errorMessage = describeError(error)
          })
        })
    }

    return {
      queue: [],
      currentIndex: -1,
      status: 'stopped',
      durationSec: 0,
      volume: 0.75,
      balance: 0,
      repeat: 'off',
      shuffle: false,
      eq: { enabled: true, preampDb: 0, bandsDb: EQ_BANDS.map(() => 0) },
      errorMessage: null,
      buffering: null,

      playQueue: (tracks, startIndex) => {
        set((state) => {
          state.queue = tracks
        })
        startTrack(startIndex)
      },

      togglePlayPause: () => {
        const { status, queue, currentIndex } = get()
        if (status === 'playing') {
          controller.pause()
          set((state) => {
            state.status = 'paused'
          })
        } else if (status === 'paused') {
          controller.resume()
          set((state) => {
            state.status = 'playing'
          })
        } else if (status === 'stopped' && queue.length > 0) {
          startTrack(currentIndex >= 0 ? currentIndex : 0)
        }
      },

      stop: () => {
        controller.unload()
        set((state) => {
          state.status = 'stopped'
          state.buffering = null
        })
      },

      next: () => {
        const { queue, currentIndex, shuffle, repeat } = get()
        const target = nextIndex(queue.length, currentIndex, shuffle, repeat)
        if (target >= 0) {
          startTrack(target)
        } else {
          get().stop()
        }
      },

      prev: () => {
        const { queue, currentIndex } = get()
        if (queue.length === 0) {
          return
        }
        if (controller.getPosition() > 3 || currentIndex <= 0) {
          startTrack(Math.max(0, currentIndex))
        } else {
          startTrack(currentIndex - 1)
        }
      },

      handleTrackEnded: () => {
        const { repeat, currentIndex } = get()
        if (repeat === 'one') {
          startTrack(currentIndex)
        } else {
          get().next()
        }
      },

      seekTo: (positionSec) => {
        controller.seekTo(positionSec)
      },

      setVolume: (volume) => {
        controller.setGlobalVolume(volume)
        set((state) => {
          state.volume = volume
        })
      },

      setBalance: (balance) => {
        controller.setBalance(balance)
        set((state) => {
          state.balance = balance
        })
      },

      cycleRepeat: () => {
        set((state) => {
          const order: RepeatMode[] = ['off', 'all', 'one']
          state.repeat = order[(order.indexOf(state.repeat) + 1) % order.length]
        })
      },

      toggleShuffle: () => {
        set((state) => {
          state.shuffle = !state.shuffle
        })
      },

      setEqBand: (index, gainDb) => {
        set((state) => {
          state.eq.bandsDb[index] = gainDb
        })
        const { eq } = get()
        applyEq(eq.bandsDb, eq.preampDb, eq.enabled)
      },

      setPreamp: (gainDb) => {
        set((state) => {
          state.eq.preampDb = gainDb
        })
        const { eq } = get()
        applyEq(eq.bandsDb, eq.preampDb, eq.enabled)
      },

      toggleEq: () => {
        set((state) => {
          state.eq.enabled = !state.eq.enabled
        })
        const { eq } = get()
        applyEq(eq.bandsDb, eq.preampDb, eq.enabled)
      },

      setEqBands: (bandsDb) => {
        set((state) => {
          state.eq.bandsDb = bandsDb
        })
        const { eq } = get()
        applyEq(eq.bandsDb, eq.preampDb, eq.enabled)
      },

      setBuffering: (bufferingState) => {
        set((state) => {
          state.buffering = bufferingState
        })
      }
    }
  })
)

export function useCurrentTrack(): QueueTrack | null {
  return usePlayerStore((state) =>
    state.currentIndex >= 0 ? (state.queue[state.currentIndex] ?? null) : null
  )
}
