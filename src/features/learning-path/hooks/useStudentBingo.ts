import { useEffect, useMemo, useState } from 'react'
import type {
  BingoAnswerRecord,
  BingoLine,
  BingoOptionKey,
  BingoQuestion,
  StudentBingoExercise,
} from '../types/studentBingo.types'
import {
  findNextCell,
  findPreviousCell,
  getBingoLines,
  getCompletedLines,
  getCorrectStreak,
} from '../utils/studentBingo.utils'

export interface BingoCelebration {
  lines: BingoLine[]
}

function buildSeed(exercise: StudentBingoExercise) {
  const answers: Record<number, BingoAnswerRecord> = {}
  const order: number[] = []
  exercise.seedAnswers.forEach((seed) => {
    const q = exercise.questions.find((item) => item.cellIndex === seed.cellIndex)
    if (!q) return
    answers[seed.cellIndex] = {
      selectedKey: seed.selectedKey,
      correct: seed.selectedKey === q.correctKey,
      seconds: seed.seconds,
    }
    order.push(seed.cellIndex)
  })
  return { answers, order }
}

/** Live mode: the answer key is not on the client, `/check` tells whether the picked option is right. */
export type BingoAnswerChecker = (
  question: BingoQuestion,
  key: BingoOptionKey,
) => Promise<{ correctKey: BingoOptionKey; explanation: string }>

export function useStudentBingo(exercise: StudentBingoExercise, check?: BingoAnswerChecker) {
  const extraFree = exercise.extraFreeCells ?? []
  const lines = useMemo(() => getBingoLines(exercise.boardSize), [exercise.boardSize])
  const questionsByCell = useMemo(() => {
    const map: Record<number, BingoQuestion> = {}
    exercise.questions.forEach((q) => {
      map[q.cellIndex] = q
    })
    return map
  }, [exercise.questions])
  const playableCells = useMemo(
    () => exercise.questions.map((q) => q.cellIndex).sort((a, b) => a - b),
    [exercise.questions],
  )

  const [answers, setAnswers] = useState<Record<number, BingoAnswerRecord>>(
    () => buildSeed(exercise).answers,
  )
  const [answerOrder, setAnswerOrder] = useState<number[]>(() => buildSeed(exercise).order)
  const [activeCell, setActiveCell] = useState<number>(exercise.initialActiveCell)
  const [questionSeconds, setQuestionSeconds] = useState<number>(
    () => buildSeed(exercise).answers[exercise.initialActiveCell]?.seconds ?? 0,
  )
  const [totalSeconds, setTotalSeconds] = useState<number>(0)
  const [celebratedLineIds, setCelebratedLineIds] = useState<string[]>(() =>
    getCompletedLines(lines, buildSeed(exercise).answers, exercise.freeCellIndex, extraFree).map((l) => l.id),
  )
  const [celebration, setCelebration] = useState<BingoCelebration | null>(null)
  const [showCompletion, setShowCompletion] = useState<boolean>(false)

  /** Live mode: answer keys and explanations revealed by `/check`, per cell. */
  const [revealed, setRevealed] = useState<Record<number, { correctKey: BingoOptionKey; explanation: string }>>({})
  const [checking, setChecking] = useState(false)
  const baseQuestion = questionsByCell[activeCell] ?? exercise.questions[0]
  const shown = revealed[baseQuestion.cellIndex]
  const activeQuestion: BingoQuestion = shown
    ? { ...baseQuestion, correctKey: shown.correctKey, solutionIntro: shown.explanation || baseQuestion.solutionIntro }
    : baseQuestion
  const activeAnswer = answers[activeQuestion.cellIndex]
  const completedLines = getCompletedLines(lines, answers, exercise.freeCellIndex, extraFree)
  const starCells = new Set(completedLines.flatMap((line) => line.cells))
  const answeredCount = Object.keys(answers).length
  const correctCount = Object.values(answers).filter((a) => a.correct).length
  const totalQuestions = exercise.questions.length
  const bingoCount = completedLines.length
  const correctStreak = getCorrectStreak(answerOrder, answers)
  const xp = exercise.baseXp + correctCount * exercise.xpPerCorrect + bingoCount * exercise.xpPerBingo
  const allAnswered = answeredCount >= totalQuestions
  const isPaused = celebration !== null || showCompletion

  useEffect(() => {
    if (isPaused) return undefined
    const timer = window.setInterval(() => {
      setTotalSeconds((prev) => prev + 1)
      if (!activeAnswer) setQuestionSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isPaused, activeAnswer])

  function openCell(cellIndex: number) {
    if (cellIndex === exercise.freeCellIndex || extraFree.includes(cellIndex) || !questionsByCell[cellIndex]) return
    setActiveCell(cellIndex)
    setQuestionSeconds(answers[cellIndex]?.seconds ?? 0)
  }

  async function answerActive(key: BingoOptionKey) {
    // A cell is recorded only once, right after the student answers it.
    if (activeAnswer || checking) return
    let correctKey = activeQuestion.correctKey
    if (check) {
      setChecking(true)
      try {
        const result = await check(activeQuestion, key)
        correctKey = result.correctKey
        setRevealed((prev) => ({ ...prev, [activeQuestion.cellIndex]: result }))
      } catch {
        return
      } finally {
        setChecking(false)
      }
    }
    const record: BingoAnswerRecord = {
      selectedKey: key,
      correct: key === correctKey,
      seconds: questionSeconds,
    }
    const nextAnswers = { ...answers, [activeQuestion.cellIndex]: record }
    setAnswers(nextAnswers)
    setAnswerOrder((prev) => [...prev, activeQuestion.cellIndex])

    const newLines = getCompletedLines(lines, nextAnswers, exercise.freeCellIndex, extraFree).filter(
      (line) => !celebratedLineIds.includes(line.id),
    )
    if (newLines.length > 0) {
      setCelebratedLineIds((prev) => [...prev, ...newLines.map((line) => line.id)])
      setCelebration({ lines: newLines })
      return
    }
    if (Object.keys(nextAnswers).length >= totalQuestions) setShowCompletion(true)
  }

  function closeCelebration() {
    setCelebration(null)
    if (allAnswered) setShowCompletion(true)
  }

  function goNext() {
    if (allAnswered) {
      setShowCompletion(true)
      return
    }
    openCell(findNextCell(playableCells, activeQuestion.cellIndex, answers))
  }

  function goPrevious() {
    openCell(findPreviousCell(playableCells, activeQuestion.cellIndex))
  }

  function restart() {
    setRevealed({})
    setAnswers({})
    setAnswerOrder([])
    setCelebratedLineIds([])
    setCelebration(null)
    setShowCompletion(false)
    setTotalSeconds(0)
    setQuestionSeconds(0)
    setActiveCell(playableCells[0] ?? 0)
  }

  return {
    exercise,
    answers,
    activeCell: activeQuestion.cellIndex,
    activeQuestion,
    activeAnswer,
    questionNumber: activeQuestion.cellIndex + 1,
    questionSeconds,
    totalSeconds,
    starCells,
    answeredCount,
    correctCount,
    totalQuestions,
    bingoCount,
    correctStreak,
    xp,
    allAnswered,
    checking,
    celebration,
    showCompletion,
    isFirstCell: playableCells[0] === activeQuestion.cellIndex,
    openCell,
    answerActive,
    closeCelebration,
    closeCompletion: () => setShowCompletion(false),
    goNext,
    goPrevious,
    restart,
  }
}

export type StudentBingoGame = ReturnType<typeof useStudentBingo>

