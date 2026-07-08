import type { ReactNode } from 'react'

interface WinampWindowProps {
  title: string
  className?: string
  children: ReactNode
}

export function WinampWindow({ title, className, children }: WinampWindowProps): JSX.Element {
  return (
    <div className={`wa-window ${className ?? ''}`}>
      <div className="wa-titlebar">
        <div className="wa-titlebar-stripes" />
        <span className="wa-titlebar-text">{title}</span>
        <div className="wa-titlebar-stripes" />
      </div>
      {children}
    </div>
  )
}
