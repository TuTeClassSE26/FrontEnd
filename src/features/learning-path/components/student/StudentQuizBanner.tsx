import { useEffect, type CSSProperties, type ReactNode } from 'react'
import type { QuizBanner, QuizBannerIcon } from '../../utils/quizCheer'

const FLAME_IMG = '/assets/gamification/lua_dong.svg'

const SYMBOLS: Record<Exclude<QuizBannerIcon, 'flame'>, ReactNode> = {
  question: <span className="slp-qb__glyph">?</span>,
  alert: <span className="slp-qb__glyph">!?</span>,
  search: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.5" y1="15.5" x2="21" y2="21" />
    </svg>
  ),
  book: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6.5C10 5 7 4.6 3.5 5v12.5C7 17.1 10 17.5 12 19c2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5Z" />
      <line x1="12" y1="6.5" x2="12" y2="19" />
    </svg>
  ),
}

/** Calls `onDone` after `ms`; the timer restarts whenever `token` changes (a new banner). */
function useAutoClose(token: number, ms: number, onDone: () => void) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, ms)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ms])
}

/**
 * Toast of the quiz: takes the place of the wood game-title banner for 1–3 s. Round badge on the left (a flame with the run
 * for praise, a symbol for cheering), the message, and a thin bar underneath that empties as the time left runs out.
 */
export function QuizToast({ banner, token, onDone }: { banner: QuizBanner; token: number; onDone: () => void }) {
  useAutoClose(token, banner.duration, onDone)
  return (
    <div
      key={token}
      className={`slp-qb slp-qb--${banner.tone} slp-qb--l${banner.level}`}
      role="status"
      aria-live="polite"
      style={{ '--qb-ms': `${banner.duration}ms` } as CSSProperties}
    >
      <span className="slp-qb__badge" aria-hidden="true">
        {banner.icon === 'flame' ? (
          <>
            <img src={FLAME_IMG} alt="" draggable={false} />
            {banner.tone === 'praise' && <b>{banner.run}</b>}
          </>
        ) : (
          SYMBOLS[banner.icon]
        )}
      </span>
      <span className="slp-qb__body">
        <strong>{banner.title}</strong>
        <small>
          {banner.sub}
          {banner.xp && <em>{banner.xp}</em>}
        </small>
      </span>
      <span className="slp-qb__bar" aria-hidden="true">
        <i />
      </span>
    </div>
  )
}

/**
 * The big flame in the middle of the screen for every 5th correct answer in a row. It closes by itself after 3 s, or on a
 * click anywhere outside the flame and its text (or Escape).
 */
export function QuizFlame({ banner, token, onDone }: { banner: QuizBanner; token: number; onDone: () => void }) {
  useAutoClose(token, banner.duration, onDone)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])
  return (
    <div className="slp-qf" role="status" aria-live="polite" onClick={onDone} key={token}>
      <div className="slp-qf__box" onClick={(event) => event.stopPropagation()}>
        <div className="slp-qf__flame">
          <img src={FLAME_IMG} alt="" draggable={false} />
          <b>{banner.run}</b>
        </div>
        <h2>{banner.title}</h2>
        <p>
          <span>Đúng {banner.run} câu liên tiếp</span>
          {banner.xp && <em>{banner.xp.includes('XP') ? '★' : '🏅'} {banner.xp}</em>}
        </p>
      </div>
    </div>
  )
}
