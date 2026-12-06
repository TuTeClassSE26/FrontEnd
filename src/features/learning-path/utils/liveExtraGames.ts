/**
 * Adapters for the extra game screens on real API data:
 * - Bingo plays a QUIZ activity (answers checked with `/check`, recorded with `/submit`);
 * - Điền ô trống plays a FLASHCARD activity (concept ↔ definition; the cards filled right are sent as known cards).
 */
import type { StudentGameKey } from '../components/student/StudentGameSwitcher'
import type { CheckedItem, FlashcardCard, LearningActivity, LearningPathDetail, QuizQuestionView, SubmitActivityPayload } from '../types/learningPathApi.types'
import type { BingoOptionKey, BingoQuestion, StudentBingoExercise } from '../types/studentBingo.types'
import type {
  FillBlankRowTheme,
  FillBlankSegment,
  StudentFillBlankExercise,
} from '../types/studentLearningPath.types'
import { stageActivities } from './liveStudentGame'

const OPTION_KEYS: BingoOptionKey[] = ['A', 'B', 'C', 'D']
const ROW_THEMES: FillBlankRowTheme[] = ['orange', 'blue', 'green', 'purple', 'red']

const isTrueFalse = (q: QuizQuestionView) => q.type.toUpperCase() === 'TRUE_FALSE'

/** Games that could play an activity. Tests (checkpoint / pre / final) use the exam player only. */
export function liveGamesFor(activity: LearningActivity): StudentGameKey[] {
  if (activity.kind === 'FLASHCARD') return (activity.content.cards ?? []).length > 0 ? ['flashcard', 'fill-blank'] : ['flashcard']
  if (activity.kind === 'MATCHING') return ['matching']
  if (activity.kind !== 'QUIZ') return []
  const questions = activity.content.questions ?? []
  if (questions.length === 0) return []
  const games: StudentGameKey[] = []
  // Single-answer MCQ practice also comes as a matching board (stem ↔ answer) from the API.
  if ((activity.content.left ?? []).length >= 2) games.push('matching')
  if (questions.every((q) => !isTrueFalse(q))) games.push('quiz')
  if (bingoCells(questions) !== null) games.push('bingo')
  return games
}

/** Tie-break order when two games have been played equally often. */
const GAME_ROTATION: StudentGameKey[] = ['flashcard', 'matching', 'fill-blank', 'quiz', 'bingo']

/**
 * The one game of every task of a path (activity id → game), spread over the whole path: walking the tasks in order,
 * each takes the game it can be played with that is not the previous task's game, then the least played so far, then
 * the least recently played. Tests get no game (exam player). The result only depends on the path, so it is stable.
 */
export function assignLiveGames(detail: LearningPathDetail | undefined): Map<string, StudentGameKey> {
  const assigned = new Map<string, StudentGameKey>()
  if (!detail) return assigned
  const played = new Map<StudentGameKey, number>()
  const lastAt = new Map<StudentGameKey, number>()
  let previous: StudentGameKey | null = null
  const stages = detail.stages.slice().sort((a, b) => a.orderIndex - b.orderIndex)
  for (const activity of stages.flatMap(stageActivities)) {
    const games = liveGamesFor(activity)
    if (games.length === 0) continue
    const score = (g: StudentGameKey) => [g === previous ? 1 : 0, played.get(g) ?? 0, lastAt.get(g) ?? -1, GAME_ROTATION.indexOf(g)]
    const pick = games.reduce((best, g) => {
      const a = score(g)
      const b = score(best)
      const i = a.findIndex((v, k) => v !== b[k])
      return i >= 0 && a[i] < b[i] ? g : best
    })
    assigned.set(activity.activityId, pick)
    played.set(pick, (played.get(pick) ?? 0) + 1)
    lastAt.set(pick, assigned.size)
    previous = pick
  }
  return assigned
}

// ── Bingo ────────────────────────────────────────────────────────────────

/** One Bingo cell = one MCQ question, or one statement of a TRUE_FALSE question. */
export interface LiveBingoCell {
  questionId: string
  /** TRUE_FALSE only. */
  statementId?: string
  /** MCQ only: option ids in A, B, C, D order. */
  optionIds?: string[]
}

export interface LiveBingo {
  activityId: string
  exercise: StudentBingoExercise
  cells: Record<number, LiveBingoCell>
}

function bingoCells(questions: QuizQuestionView[]): LiveBingoCell[] | null {
  const cells: LiveBingoCell[] = []
  for (const q of questions) {
    if (isTrueFalse(q)) q.options.forEach((o) => cells.push({ questionId: q.id, statementId: o.id }))
    else if (q.options.length >= 2 && q.options.length <= 4) cells.push({ questionId: q.id, optionIds: q.options.map((o) => o.id) })
    else return null
  }
  // Below 3 cells the free cells would complete a line on their own.
  return cells.length >= 3 && cells.length <= 24 ? cells : null
}

/**
 * Smallest board that fits (3×3, 4×4, 5×5). The classic free centre is used only when the questions fill every
 * other cell; otherwise the unused cells become free cells spread out so that no line is (almost) given away.
 */
export function bingoLayout(count: number): { size: number; free: number; extraFree: number[] } {
  const size = count <= 9 ? 3 : count <= 16 ? 4 : 5
  const total = size * size
  const centre = size % 2 === 1 && count === total - 1 ? Math.floor(total / 2) : -1
  const lines = getLines(size)
  const extraFree: number[] = []
  const needed = total - count - (centre >= 0 ? 1 : 0)
  for (let n = 0; n < needed; n += 1) {
    let best = -1
    let bestScore = Number.POSITIVE_INFINITY
    for (let cell = 0; cell < total; cell += 1) {
      if (cell === centre || extraFree.includes(cell)) continue
      // Prefer cells whose lines hold the fewest free cells (worst line first, then in total).
      const counts = lines.filter((line) => line.includes(cell)).map((line) => line.filter((c) => extraFree.includes(c)).length)
      const score = Math.max(0, ...counts) * 100 + counts.reduce((a, b) => a + b, 0) * 10 + counts.length
      if (score < bestScore) {
        bestScore = score
        best = cell
      }
    }
    extraFree.push(best)
  }
  return { size, free: centre, extraFree }
}

function getLines(size: number): number[][] {
  const range = Array.from({ length: size }, (_, i) => i)
  return [
    ...range.map((r) => range.map((c) => r * size + c)),
    ...range.map((c) => range.map((r) => r * size + c)),
    range.map((i) => i * size + i),
    range.map((i) => i * size + (size - 1 - i)),
  ]
}

export function toBingo(activity: LearningActivity, stageTitle: string): LiveBingo | null {
  const questions = activity.content.questions ?? []
  const cells = bingoCells(questions)
  if (!cells) return null
  const { size, free, extraFree } = bingoLayout(cells.length)
  const playable = Array.from({ length: size * size }, (_, i) => i).filter((i) => i !== free && !extraFree.includes(i))
  const byId = new Map(questions.map((q) => [q.id, q]))
  const map: Record<number, LiveBingoCell> = {}
  const bingoQuestions: BingoQuestion[] = cells.map((cell, index) => {
    const cellIndex = playable[index]
    map[cellIndex] = cell
    const q = byId.get(cell.questionId)!
    if (cell.statementId) {
      const statement = q.options.find((o) => o.id === cell.statementId)!
      return {
        id: `${q.id}:${statement.id}`,
        cellIndex,
        prompt: `${q.content}\n\n${statement.content}`,
        instruction: 'Mệnh đề trên đúng hay sai?',
        options: [
          { key: 'A', latex: '', text: 'Đúng' },
          { key: 'B', latex: '', text: 'Sai' },
        ],
        correctKey: 'A',
        solutionIntro: '',
        solutionLatex: '',
      }
    }
    return {
      id: q.id,
      cellIndex,
      prompt: q.content,
      instruction: 'Chọn đáp án đúng.',
      options: q.options.map((o, i) => ({ key: OPTION_KEYS[i], latex: '', text: o.content })),
      correctKey: 'A',
      solutionIntro: '',
      solutionLatex: '',
    }
  })
  return {
    activityId: activity.activityId,
    cells: map,
    exercise: {
      id: activity.activityId,
      subjectLabel: stageTitle,
      topicTitle: activity.title,
      boardSize: size,
      freeCellIndex: free,
      extraFreeCells: extraFree,
      baseXp: 0,
      xpPerCorrect: 10,
      xpPerBingo: 50,
      questions: bingoQuestions,
      seedAnswers: [],
      initialActiveCell: playable[0],
    },
  }
}

/** Payload of `/check` for one Bingo answer. */
export function bingoCheckPayload(cell: LiveBingoCell, key: BingoOptionKey): SubmitActivityPayload {
  if (cell.statementId) return { answers: [{ questionId: cell.questionId, statements: { [cell.statementId]: key === 'A' } }] }
  const optionId = cell.optionIds?.[OPTION_KEYS.indexOf(key)]
  return { answers: [{ questionId: cell.questionId, selectedOptionIds: optionId ? [optionId] : [] }] }
}

/** Reads the right key of a cell from the `/check` item of its question. */
export function bingoCorrectKey(cell: LiveBingoCell, item: CheckedItem | undefined): BingoOptionKey {
  if (cell.statementId) return item?.correctStatements?.[cell.statementId] === false ? 'B' : 'A'
  const index = cell.optionIds?.findIndex((id) => item?.correctOptionIds.includes(id)) ?? -1
  return OPTION_KEYS[Math.max(0, index)]
}

/** Every question of the activity, built from the Bingo answers (an unanswered cell sends nothing for it). */
export function bingoSubmitPayload(
  activity: LearningActivity,
  bingo: LiveBingo,
  answers: Record<number, { selectedKey: BingoOptionKey }>,
): SubmitActivityPayload {
  const questions = activity.content.questions ?? []
  return {
    answers: questions.map((q) => {
      const own = Object.entries(bingo.cells).filter(([, cell]) => cell.questionId === q.id)
      if (isTrueFalse(q)) {
        const statements: Record<string, boolean> = {}
        own.forEach(([cellIndex, cell]) => {
          const answer = answers[Number(cellIndex)]
          if (answer && cell.statementId) statements[cell.statementId] = answer.selectedKey === 'A'
        })
        return { questionId: q.id, statements }
      }
      const [cellIndex, cell] = own[0] ?? []
      const answer = cellIndex === undefined ? undefined : answers[Number(cellIndex)]
      const optionId = answer && cell?.optionIds?.[OPTION_KEYS.indexOf(answer.selectedKey)]
      return { questionId: q.id, selectedOptionIds: optionId ? [optionId] : [] }
    }),
  }
}

// ── Điền ô trống ─────────────────────────────────────────────────────────

/**
 * Concept on the left, then its definition with the card keyword blanked out (the whole definition when the card has
 * no keyword, or the keyword is not in it); the word bank holds every blank answer, shuffled.
 */
export function toFillBlankExercise(activity: LearningActivity, stageTitle: string, base: StudentFillBlankExercise): StudentFillBlankExercise {
  const cards = activity.content.cards ?? []
  const parts = cards.map(splitAtKeyword)
  const bank = parts.map((p) => p.answer)
  // Deterministic shuffle (the order of a stable id), so a reload keeps the same bank.
  const shuffled = [...bank].sort((a, b) => hash(a + activity.activityId) - hash(b + activity.activityId))
  return {
    ...base,
    title: activity.title,
    subtitle: stageTitle,
    subjectLabel: stageTitle,
    topicTitle: activity.title,
    totalQuestions: cards.length,
    initialCompletedCount: 0,
    initialSeconds: activity.estimatedMinutes * 60,
    teacherCriteriaLabel: 'Điền đúng để ghi nhớ thẻ',
    passingPercent: 0,
    wordBank: shuffled,
    rows: cards.map((card, index) => {
      const { before, answer, after } = parts[index]
      const segments: FillBlankSegment[] = []
      if (before) segments.push({ type: 'text', value: before })
      // A medium blank is at most 128px (about 10 bold characters); longer answers get the full-width blank.
      segments.push({ type: 'blank', id: card.id, expected: answer, accepted: [], width: answer.length > 10 ? 'lg' : 'md' })
      if (after) segments.push({ type: 'text', value: after })
      return {
        id: card.id,
        order: index + 1,
        theme: ROW_THEMES[index % ROW_THEMES.length],
        // With text before the blank a colon keeps the term apart from the definition ("Biệt thức: Δ = …").
        promptPrefix: before ? `${card.front}:` : card.front,
        segments,
      }
    }),
  }
}

/** Text around the keyword (case-insensitive, first occurrence); no usable keyword = the whole back is the blank. */
export function splitAtKeyword(card: FlashcardCard): { before: string; answer: string; after: string } {
  const keyword = card.keyword?.trim()
  const index = keyword ? card.back.toLowerCase().indexOf(keyword.toLowerCase()) : -1
  if (!keyword || index < 0 || keyword.length >= card.back.length) return { before: '', answer: card.back, after: '' }
  return {
    before: card.back.slice(0, index),
    answer: card.back.slice(index, index + keyword.length),
    after: card.back.slice(index + keyword.length),
  }
}

function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0
  return h
}
