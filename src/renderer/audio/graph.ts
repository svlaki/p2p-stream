import { Howler } from 'howler'
import { EQ_BANDS } from '@shared/constants'

interface GraphNodes {
  preamp: GainNode
  filters: BiquadFilterNode[]
  analyser: AnalyserNode
}

let nodes: GraphNodes | null = null

/**
 * Rewire Howler's master gain through preamp -> 10 peaking filters -> analyser
 * -> destination. Must run after the Web Audio context exists (first Howl load).
 */
export function ensureAudioGraph(): GraphNodes | null {
  if (nodes) {
    return nodes
  }
  const ctx = Howler.ctx
  const masterGain = Howler.masterGain
  if (!ctx || !masterGain) {
    return null
  }

  const preamp = ctx.createGain()
  const filters = EQ_BANDS.map((frequency) => {
    const filter = ctx.createBiquadFilter()
    filter.type = 'peaking'
    filter.frequency.value = frequency
    filter.Q.value = 1.1
    filter.gain.value = 0
    return filter
  })
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048
  analyser.smoothingTimeConstant = 0.7

  masterGain.disconnect()
  let previous: AudioNode = preamp
  masterGain.connect(preamp)
  for (const filter of filters) {
    previous.connect(filter)
    previous = filter
  }
  previous.connect(analyser)
  analyser.connect(ctx.destination)

  nodes = { preamp, filters, analyser }
  return nodes
}

export function getAnalyser(): AnalyserNode | null {
  return nodes?.analyser ?? null
}

export function applyEq(bandsDb: readonly number[], preampDb: number, enabled: boolean): void {
  if (!nodes) {
    return
  }
  nodes.preamp.gain.value = enabled ? Math.pow(10, preampDb / 20) : 1
  nodes.filters.forEach((filter, index) => {
    filter.gain.value = enabled ? (bandsDb[index] ?? 0) : 0
  })
}
