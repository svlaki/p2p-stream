import { useEffect, useRef, useState } from 'react'

interface MarqueeProps {
  text: string
}

const SEPARATOR = '  ***  '

export function Marquee({ text }: MarqueeProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const [scrolling, setScrolling] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    const measure = measureRef.current
    if (!container || !measure) {
      return
    }
    setScrolling(measure.offsetWidth > container.offsetWidth)
  }, [text])

  return (
    <div className="marquee wa-bevel-in" ref={containerRef}>
      <div className={`marquee-inner ${scrolling ? 'scrolling' : ''}`}>
        <span ref={measureRef}>{text}</span>
        {scrolling && <span>{SEPARATOR + text + SEPARATOR}</span>}
      </div>
    </div>
  )
}
