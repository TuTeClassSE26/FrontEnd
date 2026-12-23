import type { ReactNode } from 'react'

export type StageTone = 'ok' | 'active' | 'should' | 'must' | 'idle'
export type StageIcon = 'check' | 'play' | 'lock' | 'alert' | 'plus'
export type StageBar =
  /** Share of the work done, 0–100. */
  | { kind: 'percent'; value: number }
  /** One short segment per task: true = fine, false = needs attention. */
  | { kind: 'segments'; items: boolean[] }

type Props = {
  /** Centre of the round badge, in percent of the map picture. */
  pos: { left: number; top: number }
  tone: StageTone
  icon: StageIcon
  number: number
  /** Small bold line on the card, e.g. "Tuần 2". */
  label: string
  title: string
  /** State of the stage, e.g. "2/4 nhiệm vụ" or "3 việc cần sửa". */
  meta: string
  bar?: StageBar
  selected?: boolean
  dim?: boolean
  ariaLabel: string
  onClick: () => void
  children?: ReactNode
}

/** Pins on the right half of the map hang their card to the left, so it never runs off the map or onto the chest. */
export const flipsCard = (pos: { left: number }) => pos.left >= 55

const ICONS: Record<StageIcon, ReactNode> = {
  check: <polyline points="20 6 9 17 4 12" />,
  play: <polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none" />,
  lock: <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" fill="currentColor" stroke="none" />,
  alert: (
    <>
      <line x1="12" y1="6" x2="12" y2="13" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </>
  ),
}

/**
 * One stop of an island map: a round numbered badge on the road and a card with its name and state.
 * Used by the teacher's plan map (weeks) and the student's overview map (stages), so both look the same.
 */
export function MapStage({ pos, tone, icon, number, label, title, meta, bar, selected, dim, ariaLabel, onClick, children }: Props) {
  return (
    <button
      type="button"
      className={['lpm-stage', `lpm-stage--${tone}`, flipsCard(pos) ? 'is-flip' : '', selected ? 'is-selected' : '', dim ? 'is-dim' : '']
        .filter(Boolean)
        .join(' ')}
      style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-current={selected ? 'true' : undefined}
    >
      <span className="lpm-stage__badges">
        <span className="lpm-stage__num">{number}</span>
        <span className="lpm-stage__status" aria-hidden="true">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[icon]}
          </svg>
        </span>
      </span>
      <span className="lpm-stage__card">
        <span className="lpm-stage__week">{label}</span>
        <span className="lpm-stage__title" title={title}>
          {title}
        </span>
        <span className="lpm-stage__meta">{meta}</span>
        {bar?.kind === 'percent' && (
          <span className="lpm-stage__bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, Math.max(0, bar.value))}%` }} />
          </span>
        )}
        {bar?.kind === 'segments' && bar.items.length > 0 && (
          <span className="lpm-stage__segments" aria-hidden="true">
            {bar.items.map((fine, index) => (
              <i key={index} className={fine ? 'is-ok' : 'is-fix'} />
            ))}
          </span>
        )}
        {children}
      </span>
    </button>
  )
}
