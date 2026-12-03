import { useEffect, useState } from 'react'
import { App } from 'antd'
import { learningPathApi } from '../api/learningPath.api'
import type {
  LearningActivity,
  LearningPathDetail,
  LearningPathSummary,
  SubmitActivityPayload,
  SubmitActivityResult,
} from '../types/learningPathApi.types'
import type { StudentStageTask } from '../types/studentLearningPath.types'
import type { BingoOptionKey, BingoQuestion } from '../types/studentBingo.types'
import type { StudentGameKey } from '../components/student/StudentGameSwitcher'
import {
  bingoCheckPayload,
  bingoCorrectKey,
  bingoSubmitPayload,
  liveGamesFor,
  toBingo,
  toFillBlankExercise,
  toTrueFalse,
  trueFalseKey,
  trueFalsePayload,
  type LiveBingo,
  type LiveTrueFalse,
} from '../utils/liveExtraGames'
import {
  findActivity,
  gameFor,
  toFlashcardDeck,
  toMatchingExercise,
  toQuizExercise,
  toStudentState,
  type LiveQuizExercise,
} from '../utils/liveStudentGame'
import { matchingPayload } from '../utils/matchingGame'
import { useMyLearningPath, useMyLearningPaths, useSubmitActivity } from './useLearningPathQueries'
import { useStudentLearningPath } from './useStudentLearningPath'

export interface LiveGameBridge {
  /** True once the game state holds this path (not the demo data). */
  ready: boolean
  loading: boolean
  /** The list of paths has loaded (even when empty). */
  pathsLoaded: boolean
  error: unknown
  paths: LearningPathSummary[]
  activePathId: string | null
  selectPath: (id: string) => void
  detail: LearningPathDetail | undefined
  /** Quiz content of the open game quiz (`correctIndex` = -1 until checked). */
  quiz: LiveQuizExercise | null
  /** A test (checkpoint / pre-test / final test) played in the exam player. */
  exam: LearningActivity | null
  closeExam: () => void
  /** Result of the last submit, shown in a modal. */
  result: { activity: LearningActivity; result: SubmitActivityResult } | null
  closeResult: () => void
  retry: () => void
  submitting: boolean
  /** Records an attempt for the activity and shows its result. */
  submit: (activityId: string, payload: SubmitActivityPayload) => Promise<SubmitActivityResult | null>
  /** Instant feedback for a game quiz answer: index of the right option (or -1) and the explanation. */
  checkQuizAnswer: (activityId: string, questionId: string, optionIndex: number) => Promise<{ correctIndex: number; explanation: string }>
  /** Instant feedback for matching pairs: leftId → right id of the correct pair. */
  checkMatches: (activityId: string, matches: Record<string, string>) => Promise<Record<string, string>>
  submitMatches: (activityId: string, pairs: Record<string, string>) => Promise<unknown>
  /** Is one pair of the matching board right? Works for MATCHING and for a QUIZ played as matching. Records nothing. */
  checkPair: (activityId: string, leftId: string, rightId: string) => Promise<boolean>
  /** Games that can play a task (default first); empty for tests, which open in the exam player. */
  gamesFor: (taskId: string) => StudentGameKey[]
  /** Bingo on the open QUIZ activity. */
  bingo: LiveBingo | null
  checkBingo: (question: BingoQuestion, key: BingoOptionKey) => Promise<{ correctKey: BingoOptionKey; explanation: string }>
  finishBingo: (answers: Record<number, { selectedKey: BingoOptionKey }>) => Promise<void>
  /** Đúng / Sai on the open QUIZ activity. */
  trueFalse: LiveTrueFalse | null
  /** Checks every row, records the attempt and returns the right answer of each row. */
  finishTrueFalse: (picks: Record<string, boolean>) => Promise<Record<string, { correct: boolean; explanation: string }> | null>
  /** Điền ô trống on the open FLASHCARD activity. */
  fillBlankActivityId: string | null
  finishFillBlank: (knownCardIds: string[]) => Promise<void>
}

/**
 * The student game screen fed by the real API. Wraps the demo flow and swaps its data source:
 * stages/tasks come from GET /api/student/learning-paths/{id}, every "open game" button opens the game that
 * fits the activity kind, and results go to POST .../activities/{id}/check|submit.
 */
/**
 * @param requestedPathId path chosen on the list page (`?pathId=`). `null` = nothing chosen yet (no detail is loaded);
 * `undefined` = pick the first path.
 */
export function useLiveStudentLearningPath(classId: string | undefined, studentName = 'bạn', requestedPathId?: string | null) {
  const { message } = App.useApp()
  const base = useStudentLearningPath({ live: true })
  const { replaceState, setActiveFlashcardIndex } = base
  const pathsQuery = useMyLearningPaths()
  const paths = (pathsQuery.data ?? []).filter((p) => !classId || p.classId === classId)
  const [chosenPathId, setChosenPathId] = useState<string | null>(null)
  const wanted = requestedPathId === undefined ? chosenPathId : requestedPathId
  const activePathId = paths.some((p) => p.learningPathId === wanted)
    ? wanted
    : requestedPathId === null
      ? null
      : (paths[0]?.learningPathId ?? null)
  const detailQuery = useMyLearningPath(activePathId)
  const detail = detailQuery.data
  const submitMutation = useSubmitActivity(activePathId ?? 'none')

  const [quiz, setQuiz] = useState<LiveQuizExercise | null>(null)
  const [exam, setExam] = useState<LearningActivity | null>(null)
  const [result, setResult] = useState<LiveGameBridge['result']>(null)
  const [bingo, setBingo] = useState<LiveBingo | null>(null)
  const [trueFalse, setTrueFalse] = useState<LiveTrueFalse | null>(null)
  const [fillBlankActivityId, setFillBlankActivityId] = useState<string | null>(null)

  useEffect(() => {
    if (detail) replaceState((prev) => toStudentState(detail, prev, studentName))
  }, [detail, replaceState, studentName])

  function start(task?: StudentStageTask, game?: StudentGameKey) {
    const target = task ?? base.currentTask
    const found = target ? findActivity(detail, target.id) : undefined
    if (!found) return
    const { stage, activity } = found
    if (activity.status === 'LOCKED') {
      void message.info('Nhiệm vụ này chưa mở. Em hãy hoàn thành nhiệm vụ trước đó nhé.')
      return
    }
    // A finished task can be redone as practice: it is graded, but the progress already recorded stays.
    if (activity.status !== 'AVAILABLE' && activity.kind !== 'FLASHCARD')
      void message.info('Em đang làm lại để luyện tập. Kết quả lần này không thay đổi tiến độ đã ghi.')
    const games = liveGamesFor(activity)
    if (game && !games.includes(game)) {
      base.closeTaskPopup()
      if (games.length === 0) setExam(activity)
      else void message.info('Nhiệm vụ này không chơi được bằng trò này.')
      return
    }
    base.closeTaskPopup()
    if (game === 'bingo') {
      const board = toBingo(activity, stage.title)
      if (!board) return
      setBingo(board)
      base.openBingoExercise(target)
      return
    }
    const quizDefaultsToTrueFalse = !game && activity.kind === 'QUIZ' && gameFor(activity) !== 'quiz' && games.includes('true-false')
    if (game === 'true-false' || quizDefaultsToTrueFalse) {
      const tf = toTrueFalse(activity)
      setTrueFalse(tf)
      setFillBlankActivityId(null)
      replaceState((prev) => ({
        ...prev,
        fillBlankExercise: {
          ...prev.fillBlankExercise,
          title: activity.title,
          subtitle: stage.title,
          topicTitle: activity.title,
          totalQuestions: tf.questions.length,
          initialCompletedCount: 0,
          initialSeconds: activity.estimatedMinutes * 60,
          rows: [],
          wordBank: [],
          trueFalseQuestions: tf.questions,
        },
      }))
      base.openFillBlankExercise(target, 'true-false')
      return
    }
    if (game === 'fill-blank') {
      setFillBlankActivityId(activity.activityId)
      setTrueFalse(null)
      replaceState((prev) => ({ ...prev, fillBlankExercise: toFillBlankExercise(activity, stage.title, prev.fillBlankExercise) }))
      base.openFillBlankExercise(target, 'fill-blank')
      return
    }
    const screen = game === 'quiz' || game === 'flashcard' || game === 'matching' ? game : gameFor(activity)
    switch (screen) {
      case 'flashcard':
        replaceState((prev) => ({ ...prev, flashcardDeck: toFlashcardDeck(activity, stage.title) }))
        setActiveFlashcardIndex(0)
        base.openFlashcardLesson(target)
        break
      case 'matching':
        replaceState((prev) => ({ ...prev, matchingExercise: toMatchingExercise(activity, stage.title) }))
        base.openMatchingExercise(target)
        break
      case 'quiz':
        setQuiz(toQuizExercise(activity, stage.title))
        base.openQuizExercise(target)
        break
      default:
        setExam(activity)
    }
  }

  async function submit(activityId: string, payload: SubmitActivityPayload) {
    const found = findActivity(detail, activityId)
    if (!found || found.activity.status === 'LOCKED') return null
    try {
      const res = await submitMutation.mutateAsync({ activityId, payload })
      setExam(null)
      setResult({ activity: found.activity, result: res })
      // The next unfinished task becomes the current one in the stage view.
      base.clearTaskSelection()
      return res
    } catch (error) {
      void message.error(error instanceof Error ? error.message : 'Không nộp được bài, em thử lại nhé.')
      return null
    }
  }

  async function checkQuizAnswer(activityId: string, questionId: string, optionIndex: number) {
    const optionIds = quiz?.optionIds[questionId] ?? []
    const [item] = await learningPathApi.checkActivity(activityId, {
      answers: [{ questionId, selectedOptionIds: optionIds[optionIndex] ? [optionIds[optionIndex]] : [] }],
    })
    return {
      correctIndex: item ? optionIds.findIndex((id) => item.correctOptionIds.includes(id)) : -1,
      explanation: item?.explanation ?? '',
    }
  }

  async function checkBingo(question: BingoQuestion, key: BingoOptionKey) {
    const cell = bingo?.cells[question.cellIndex]
    if (!bingo || !cell) throw new Error('Ô Bingo không thuộc nhiệm vụ này.')
    const items = await learningPathApi.checkActivity(bingo.activityId, bingoCheckPayload(cell, key))
    const item = items.find((i) => i.itemId === cell.questionId)
    const correctKey = bingoCorrectKey(cell, item)
    const right = question.options.find((o) => o.key === correctKey)
    return {
      correctKey,
      explanation: item?.explanation || `Đáp án đúng là ${correctKey}${right?.text ? `: ${right.text}` : ''}.`,
    }
  }

  async function finishBingo(answers: Record<number, { selectedKey: BingoOptionKey }>) {
    const found = bingo ? findActivity(detail, bingo.activityId) : undefined
    if (!bingo || !found) return
    await submit(bingo.activityId, bingoSubmitPayload(found.activity, bingo, answers))
  }

  async function finishTrueFalse(picks: Record<string, boolean>) {
    const found = trueFalse ? findActivity(detail, trueFalse.activityId) : undefined
    if (!trueFalse || !found) return null
    const payload = trueFalsePayload(found.activity, trueFalse, picks)
    try {
      const checked = await learningPathApi.checkActivity(trueFalse.activityId, payload)
      const key = trueFalseKey(trueFalse, checked)
      await submit(trueFalse.activityId, payload)
      return key
    } catch (error) {
      void message.error(error instanceof Error ? error.message : 'Không kiểm tra được, em thử lại nhé.')
      return null
    }
  }

  async function finishFillBlank(knownCardIds: string[]) {
    if (!fillBlankActivityId) return
    await submit(fillBlankActivityId, { knownCardIds })
  }

  function gamesFor(taskId: string) {
    const found = findActivity(detail, taskId)
    return found ? liveGamesFor(found.activity) : []
  }

  /**
   * Right answer of each left item of a page. MATCHING returns `correctRightId`; a QUIZ played as matching pairs a
   * question with an option, so its answer is the question's correct option.
   */
  async function checkMatches(activityId: string, matches: Record<string, string>) {
    const found = findActivity(detail, activityId)
    const payload = found
      ? matchingPayload(found.activity, matches)
      : { matches: Object.entries(matches).map(([leftId, rightId]) => ({ leftId, rightId })) }
    const items = await learningPathApi.checkActivity(activityId, payload)
    return Object.fromEntries(
      items
        .map((i) => [i.itemId, i.correctRightId ?? i.correctOptionIds[0]] as const)
        .filter(([, right]) => Boolean(right)),
    ) as Record<string, string>
  }

  /** Records a matching board (MATCHING pairs, or QUIZ answers when a quiz is played as matching). */
  function submitMatches(activityId: string, pairs: Record<string, string>) {
    const found = findActivity(detail, activityId)
    return submit(activityId, found ? matchingPayload(found.activity, pairs) : { matches: Object.entries(pairs).map(([leftId, rightId]) => ({ leftId, rightId })) })
  }

  /** Leaving the flashcards records them: a card flipped at least once counts as studied. */
  function backToStageDetail() {
    if (base.viewMode === 'flashcard') {
      const deck = base.flashcardDeck
      const studied = deck.cards.filter((c) => c.completed).map((c) => c.id)
      const open = findActivity(detail, deck.taskId)?.activity.status === 'AVAILABLE'
      // Reviewing finished flashcards records nothing (the spaced-repetition queue handles review).
      if (open && deck.cards.length > 0 && studied.length > 0) void submit(deck.taskId, { knownCardIds: studied })
    }
    base.backToStageDetail()
  }

  async function checkPair(activityId: string, leftId: string, rightId: string) {
    const found = findActivity(detail, activityId)
    if (!found) return false
    const items = await learningPathApi.checkActivity(activityId, matchingPayload(found.activity, { [leftId]: rightId }))
    return items.find((i) => i.itemId === leftId)?.correct ?? false
  }

  function retry() {
    const activityId = result?.activity.activityId
    setResult(null)
    const task = base.state.stages.flatMap((s) => s.tasks).find((t) => t.id === activityId)
    if (task) start(task)
  }

  const firstTaskId = base.state.stages[0]?.tasks[0]?.id ?? ''
  const live: LiveGameBridge = {
    ready: Boolean(detail && findActivity(detail, firstTaskId)),
    loading: pathsQuery.isLoading || (Boolean(activePathId) && detailQuery.isLoading),
    pathsLoaded: pathsQuery.isSuccess,
    error: pathsQuery.error ?? detailQuery.error,
    paths,
    activePathId,
    selectPath: setChosenPathId,
    detail,
    quiz,
    exam,
    closeExam: () => setExam(null),
    result,
    closeResult: () => setResult(null),
    retry,
    submitting: submitMutation.isPending,
    submit,
    checkQuizAnswer,
    checkMatches,
    submitMatches,
    checkPair,
    gamesFor,
    bingo,
    checkBingo,
    finishBingo,
    trueFalse,
    finishTrueFalse,
    fillBlankActivityId,
    finishFillBlank,
  }

  return {
    ...base,
    live,
    backToStageDetail,
    openFlashcardLesson: (task?: StudentStageTask) => start(task, 'flashcard'),
    openMatchingExercise: (task?: StudentStageTask) => start(task, 'matching'),
    openQuizExercise: (task?: StudentStageTask) => start(task, 'quiz'),
    openBingoExercise: (task?: StudentStageTask) => start(task, 'bingo'),
    openFillBlankExercise: (task?: StudentStageTask, mode: 'fill-blank' | 'true-false' = 'fill-blank') => start(task, mode),
    /** Opens the task with its default game (or the exam player for tests). */
    startTask: (task?: StudentStageTask) => start(task),
    /** Real data has nothing to reset: re-map it from the API. */
    resetDemo: () => replaceState((prev) => (detail ? toStudentState(detail, prev, studentName) : prev)),
    /** No demo unlocking with real data: the button opens the task instead. */
    toggleTaskComplete: (_stageId: number, taskId: string) =>
      start(base.state.stages.flatMap((s) => s.tasks).find((t) => t.id === taskId)),
  }
}
