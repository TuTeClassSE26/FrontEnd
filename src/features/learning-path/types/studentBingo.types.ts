export type BingoOptionKey = 'A' | 'B' | 'C' | 'D'

export interface BingoOption {
  key: BingoOptionKey
  /** LaTeX shown inside the answer card. */
  latex: string
  /** Plain text with optional `$...$` math (real questions); used instead of `latex` when set. */
  text?: string
}

export interface BingoQuestion {
  id: string
  /** Position on the 5x5 board (0-24). The board number shown is `cellIndex + 1`. */
  cellIndex: number
  /** Question text; inline math is wrapped with `$...$`. */
  prompt: string
  instruction: string
  options: BingoOption[]
  correctKey: BingoOptionKey
  solutionIntro: string
  /** Body of a KaTeX `aligned` block (rows separated by `\\`). */
  solutionLatex: string
}

export type BingoLineKind = 'row' | 'column' | 'diagonal'

export interface BingoLine {
  id: string
  kind: BingoLineKind
  cells: number[]
}

export interface BingoAnswerRecord {
  selectedKey: BingoOptionKey
  correct: boolean
  seconds: number
}

export interface StudentBingoExercise {
  id: string
  subjectLabel: string
  topicTitle: string
  boardSize: number
  freeCellIndex: number
  /** Extra cells with no question (small real quizzes); they count as free for Bingo lines. */
  extraFreeCells?: number[]
  baseXp: number
  xpPerCorrect: number
  xpPerBingo: number
  questions: BingoQuestion[]
  /** Demo progress (cellIndex -> chosen option) so the board opens mid-game as in the mockup. */
  seedAnswers: Array<{ cellIndex: number; selectedKey: BingoOptionKey; seconds: number }>
  initialActiveCell: number
}

