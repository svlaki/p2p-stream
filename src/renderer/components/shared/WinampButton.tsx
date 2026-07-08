import type { ButtonHTMLAttributes } from 'react'

interface WinampButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  lit?: boolean
  pressed?: boolean
}

export function WinampButton({
  lit = false,
  pressed = false,
  className,
  children,
  ...rest
}: WinampButtonProps): JSX.Element {
  const classes = [
    'wa-button',
    lit ? 'wa-button-lit' : '',
    pressed ? 'wa-button-pressed' : '',
    className ?? ''
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}
