import { useCallback, useRef, type CSSProperties, type PointerEvent } from 'react'

interface WinampSliderProps {
  orientation: 'horizontal' | 'vertical'
  /** Normalized 0..1. Vertical sliders: 1 is the top. */
  value: number
  onInput: (value: number) => void
  onCommit?: (value: number) => void
  className?: string
  style?: CSSProperties
  /** Renders the green->red volume gradient under the thumb. */
  volumeFill?: boolean
  title?: string
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function WinampSlider({
  orientation,
  value,
  onInput,
  onCommit,
  className,
  style,
  volumeFill = false,
  title
}: WinampSliderProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const latestRef = useRef(value)

  const valueFromEvent = useCallback(
    (event: PointerEvent<HTMLDivElement>): number => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) {
        return value
      }
      if (orientation === 'horizontal') {
        return clamp01((event.clientX - rect.left) / rect.width)
      }
      return clamp01(1 - (event.clientY - rect.top) / rect.height)
    },
    [orientation, value]
  )

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    const next = valueFromEvent(event)
    latestRef.current = next
    onInput(next)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) {
      return
    }
    const next = valueFromEvent(event)
    latestRef.current = next
    onInput(next)
  }

  const handlePointerUp = (): void => {
    if (!draggingRef.current) {
      return
    }
    draggingRef.current = false
    onCommit?.(latestRef.current)
  }

  const clamped = clamp01(value)
  const thumbStyle: CSSProperties =
    orientation === 'horizontal'
      ? { left: `calc(${clamped * 100}% - 7px)`, top: '50%', transform: 'translateY(-50%)' }
      : { top: `calc(${(1 - clamped) * 100}% - 4px)`, left: '50%', transform: 'translateX(-50%)' }

  return (
    <div
      ref={containerRef}
      className={`wa-slider ${orientation} ${className ?? ''}`}
      style={style}
      title={title}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="wa-slider-track" />
      {volumeFill && (
        <div className="wa-slider-fill-volume" style={{ width: `${clamped * 100}%` }} />
      )}
      <div className="wa-slider-thumb" style={thumbStyle} />
    </div>
  )
}
