import type { ReactNode } from 'react'

export function Button({
  children,
  onClick,
  kind = 'secondary',
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
}) {
  return (
    <button type="button" className={`lp-button lp-button--${kind}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}
