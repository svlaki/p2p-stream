import { useEffect, useRef, useState } from 'react'
import { usePlayerStore } from '@renderer/state/player.store'
import { getAnalyser } from '@renderer/audio/graph'
import { vizColors } from '@renderer/styles/theme'

type VizMode = 'oscilloscope' | 'spectrum'

const WIDTH = 192
const HEIGHT = 44
const BAR_COUNT = 24

function drawIdle(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = vizColors.background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.strokeStyle = vizColors.greenDim
  ctx.beginPath()
  ctx.moveTo(0, HEIGHT / 2)
  ctx.lineTo(WIDTH, HEIGHT / 2)
  ctx.stroke()
}

function drawOscilloscope(ctx: CanvasRenderingContext2D, analyser: AnalyserNode): void {
  const data = new Uint8Array(analyser.fftSize)
  analyser.getByteTimeDomainData(data)
  ctx.fillStyle = vizColors.background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.strokeStyle = vizColors.green
  ctx.lineWidth = 1
  ctx.beginPath()
  const step = data.length / WIDTH
  for (let x = 0; x < WIDTH; x += 1) {
    const sample = data[Math.floor(x * step)] / 255
    const y = sample * HEIGHT
    if (x === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
}

function drawSpectrum(ctx: CanvasRenderingContext2D, analyser: AnalyserNode): void {
  const data = new Uint8Array(analyser.frequencyBinCount)
  analyser.getByteFrequencyData(data)
  ctx.fillStyle = vizColors.background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  const barWidth = WIDTH / BAR_COUNT
  const binsPerBar = Math.floor(data.length / 2 / BAR_COUNT)
  for (let bar = 0; bar < BAR_COUNT; bar += 1) {
    let sum = 0
    for (let bin = 0; bin < binsPerBar; bin += 1) {
      sum += data[bar * binsPerBar + bin]
    }
    const magnitude = sum / binsPerBar / 255
    const barHeight = Math.max(1, magnitude * HEIGHT)
    const gradient = ctx.createLinearGradient(0, HEIGHT - barHeight, 0, HEIGHT)
    gradient.addColorStop(0, vizColors.peak)
    gradient.addColorStop(0.4, vizColors.greenBright)
    gradient.addColorStop(1, vizColors.greenDim)
    ctx.fillStyle = gradient
    ctx.fillRect(bar * barWidth + 1, HEIGHT - barHeight, barWidth - 2, barHeight)
  }
}

export function Visualization(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<VizMode>('spectrum')
  const status = usePlayerStore((state) => state.status)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) {
      return
    }
    let frame = 0
    const render = (): void => {
      const analyser = getAnalyser()
      if (status === 'playing' && analyser) {
        if (mode === 'oscilloscope') {
          drawOscilloscope(ctx, analyser)
        } else {
          drawSpectrum(ctx, analyser)
        }
      } else {
        drawIdle(ctx)
      }
      frame = requestAnimationFrame(render)
    }
    render()
    return () => cancelAnimationFrame(frame)
  }, [mode, status])

  return (
    <canvas
      ref={canvasRef}
      className="viz-canvas wa-bevel-in"
      width={WIDTH}
      height={HEIGHT}
      title="Click to switch visualization"
      onClick={() => setMode((prev) => (prev === 'spectrum' ? 'oscilloscope' : 'spectrum'))}
    />
  )
}
