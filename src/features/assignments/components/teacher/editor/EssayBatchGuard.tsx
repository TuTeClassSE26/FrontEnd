import type { ReactNode } from 'react'

interface EssayBatchGuardProps {
  /** An AI barem is being written for this essay: its editor takes no input until it is done. */
  locked: boolean
  children: ReactNode
}

export function EssayBatchGuard({ locked, children }: EssayBatchGuardProps) {
  return (
    <div className="assignment-essay-batch-guard" inert={locked || undefined} aria-busy={locked}>
      {children}
    </div>
  )
}
