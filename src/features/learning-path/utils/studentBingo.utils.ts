import type {
  BingoAnswerRecord,
  BingoLine,
  BingoLineKind,
} from '../types/studentBingo.types'

/** All winning lines of a square board: rows, columns and the two diagonals. */
export function getBingoLines(size: number): BingoLine[] {
  const range = Array.from({ length: size }, (_, i) => i)
  const rows = range.map((r) => ({
    id: `row-${r}`,
    kind: 'row' as const,
    cells: range.map((c) => r * size + c),
  }))
  const columns = range.map((c) => ({
    id: `col-${c}`,
    kind: 'column' as const,
    cells: range.map((r) => r * size + c),
  }))
  const diagonals: BingoLine[] = [
    { id: 'diag-main', kind: 'diagonal', cells: range.map((i) => i * size + i) },
    { id: 'diag-anti', kind: 'diagonal', cells: range.map((i) => i * size + (size - 1 - i)) },
  ]
  return [...rows, ...columns, ...diagonals]
}

/** A line counts as Bingo only when every cell is the FREE cell or answered correctly. */
export function getCompletedLines(
  lines: BingoLine[],
  answers: Record<number, BingoAnswerRecord>,
  freeCellIndex: number,
  extraFreeCells: readonly number[] = [],
): BingoLine[] {
  return lines.filter((line) =>
    line.cells.every(
      (cell) => cell === freeCellIndex || extraFreeCells.includes(cell) || answers[cell]?.correct === true,
    ),
  )
}

/** Number of consecutive correct answers counted back from the latest answer. */
export function getCorrectStreak(
  answerOrder: number[],
  answers: Record<number, BingoAnswerRecord>,
): number {
  let streak = 0
  for (let i = answerOrder.length - 1; i >= 0; i -= 1) {
    if (!answers[answerOrder[i]]?.correct) break
    streak += 1
  }
  return streak
}

export function describeBingoLine(kind: BingoLineKind): string {
  if (kind === 'row') return 'hàng ngang'
  if (kind === 'column') return 'cột dọc'
  return 'đường chéo'
}

export function formatBingoClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/** Next cell to open: the first unanswered cell after `from` (wrapping), else the next playable cell. */
export function findNextCell(
  playableCells: number[],
  from: number,
  answers: Record<number, BingoAnswerRecord>,
): number {
  const start = playableCells.indexOf(from)
  const ordered = [...playableCells.slice(start + 1), ...playableCells.slice(0, start + 1)]
  const unanswered = ordered.find((cell) => !answers[cell])
  if (unanswered !== undefined) return unanswered
  return playableCells[Math.min(playableCells.length - 1, start + 1)] ?? from
}

export function findPreviousCell(playableCells: number[], from: number): number {
  const index = playableCells.indexOf(from)
  return playableCells[Math.max(0, index - 1)] ?? from
}

