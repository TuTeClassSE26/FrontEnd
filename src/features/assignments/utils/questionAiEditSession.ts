/**
 * Per-question "Sửa bằng AI" state kept for the browser tab, so a reload neither loses the pending proposal
 * (its result stays on the server: only the edit id is needed to load it again) nor the figure of a proposal
 * the teacher just applied.
 */

export interface StoredAiEditSession {
  editId: string | null
  prompt: string
  /** The figure the last unapplied proposal would save, when a follow-up keeps it. */
  figure?: { figureAction: 'redraw' | 'remove'; figureSource: string | null; figurePreviewUrl: string | null } | null
}

export interface StoredAppliedFigure {
  previewUrl: string | null
  /** The saved question still has to get the figure (draw it once its review is loaded). */
  requested: boolean
  savedAt: number
}

const SESSION_PREFIX = 'tuteclass_ai_edit_'
const FIGURE_PREFIX = 'tuteclass_ai_figure_'
// Preview links are signed for 30 minutes.
const FIGURE_TTL_MS = 25 * 60 * 1000

const key = (prefix: string, jobId: string, questionId: string) => `${prefix}${jobId}_${questionId}`

function read<T>(name: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(name)
    return raw ? JSON.parse(raw) as T : null
  } catch {
    return null
  }
}

function write(name: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    if (value === null) window.sessionStorage.removeItem(name)
    else window.sessionStorage.setItem(name, JSON.stringify(value))
  } catch {
    // Storage full or disabled: the session simply is not restored.
  }
}

export function readAiEditSession(jobId: string, questionId: string): StoredAiEditSession | null {
  const value = read<StoredAiEditSession>(key(SESSION_PREFIX, jobId, questionId))
  return value && typeof value.prompt === 'string' ? value : null
}

export function writeAiEditSession(jobId: string, questionId: string, session: StoredAiEditSession | null) {
  const empty = !session || (!session.editId && !session.prompt.trim())
  write(key(SESSION_PREFIX, jobId, questionId), empty ? null : session)
}

export function readAppliedFigure(jobId: string, questionId: string): StoredAppliedFigure | null {
  const value = read<StoredAppliedFigure>(key(FIGURE_PREFIX, jobId, questionId))
  if (!value || typeof value.savedAt !== 'number') return null
  if (Date.now() - value.savedAt > FIGURE_TTL_MS) {
    write(key(FIGURE_PREFIX, jobId, questionId), null)
    return null
  }
  return value
}

export function writeAppliedFigure(jobId: string, questionId: string, figure: StoredAppliedFigure | null) {
  write(key(FIGURE_PREFIX, jobId, questionId), figure)
}
