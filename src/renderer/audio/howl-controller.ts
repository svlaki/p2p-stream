import { Howl, Howler } from 'howler'
import { createLogger } from '@shared/utils/logger'
import { ensureAudioGraph } from './graph'

const log = createLogger('howl-controller')

export interface LoadCallbacks {
  onLoad: (durationSec: number) => void
  onEnd: () => void
  onError: (message: string) => void
}

interface CurrentPlayback {
  howl: Howl
  key: string
}

let current: CurrentPlayback | null = null

export function loadAndPlayUrl(
  url: string,
  format: string,
  key: string,
  displayName: string,
  balance: number,
  callbacks: LoadCallbacks
): void {
  unload()

  const howl = new Howl({
    src: [url],
    format: [format],
    html5: false
  })

  howl.once('load', () => {
    ensureAudioGraph()
    callbacks.onLoad(howl.duration())
  })
  howl.on('end', callbacks.onEnd)
  howl.on('loaderror', (_id, error) => {
    log.error(`load error for ${url}`, error)
    callbacks.onError(`Could not load "${displayName}"`)
  })
  howl.on('playerror', (_id, error) => {
    log.error(`play error for ${url}`, error)
    callbacks.onError(`Could not play "${displayName}"`)
  })

  howl.stereo(balance)
  howl.play()
  current = { howl, key }
}

export function pause(): void {
  current?.howl.pause()
}

export function resume(): void {
  current?.howl.play()
}

export function unload(): void {
  if (current) {
    current.howl.off()
    current.howl.unload()
    current = null
  }
}

export function seekTo(positionSec: number): void {
  current?.howl.seek(positionSec)
}

export function getPosition(): number {
  const value = current?.howl.seek()
  return typeof value === 'number' ? value : 0
}

export function setBalance(balance: number): void {
  current?.howl.stereo(balance)
}

export function setGlobalVolume(volume: number): void {
  Howler.volume(volume)
}

export function currentKey(): string | null {
  return current?.key ?? null
}
