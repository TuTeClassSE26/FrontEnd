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
import {
  findActivity,
  gameFor,
  toFlashcardDeck,
  toMatchingExercise,
  toQuizExercise,
  toStudentState,
  type LiveQuizExercise,
} from '../utils/liveStudentGame'
import { useMyLearningPath, useMyLearningPaths, useSubmitActivity } from './useLearningPathQueries'
import { useStudentLearningPath } from './useStudentLearningPath'

export interface LiveGameBridge {
  /** True once the game state holds this path (not the demo data). */
  ready: boolean
  loading: boolean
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
}

/**
 * The student game screen fed by the real API. Wraps the demo flow and swaps its data source:
 * stages/tasks come from GET /api/student/learning-paths/{id}, every "open game" button opens the game that
 * fits the activity kind, and results go to POST .../activities/{id}/check|submit.
 */
export function useLiveStudentLearningPath(classId: string | undefined, studentName = 'bạn') {
  const { message } = App.useApp()
  const base = useStudentLearningPath({ live: true })
  const { replaceState, setActiveFlashcardIndex } = base
  const pathsQuery = useMyLearningPaths()
  const paths = (pathsQuery.data ?? []).filter((p) => !classId || p.classId === classId)
  const [chosenPathId, setChosenPathId] = useState<string | null>(null)
  const activePathId = paths.some((p) => p.learningPathId === chosenPathId)
    ? chosenPathId
    : (paths[0]?.learningPathId ?? null)
  const detailQuery = useMyLearningPath(activePathId)
  const detail = detailQuery.data
  const submitMutation = useSubmitActivity(activePathId ?? 'none')

  const [quiz, setQuiz] = useState<LiveQuizExercise | null>(null)
  const [exam, setExam] = useState<LearningActivity | null>(null)
  const [result, setResult] = useState<LiveGameBridge['result']>(null)

  useEffect(() => {
    if (detail) replaceState((prev) => toStudentState(detail, prev, studentName))
  }, [detail, replaceState, studentName])

  function start(task?: StudentStageTask) {
    const target = task ?? base.currentTask
    const found = target ? findActivity(detail, target.id) : undefined
    if (!found) return
    const { stage, activity } = found
    if (activity.status === 'LOCKED') {
      void message.info('Nhiệm vụ này chưa mở. Em hãy hoàn thành nhiệm vụ trước đó nhé.')
      return
    }
    base.closeTaskPopup()
    switch (gameFor(activity)) {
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
    if (!found || found.activity.status !== 'AVAILABLE') return null
    try {
      const res = await submitMutation.mutateAsync({ activityId, payload })
      setExam(null)
      setResult({ activity: found.activity, result: res })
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

  async function checkMatches(activityId: string, matches: Record<string, string>) {
    const items = await learningPathApi.checkActivity(activityId, {
      matches: Object.entries(matches).map(([leftId, rightId]) => ({ leftId, rightId })),
    })
    return Object.fromEntries(items.filter((i) => i.correctRightId).map((i) => [i.itemId, i.correctRightId!]))
  }

  /** Leaving the flashcards records them: a card flipped at least once counts as studied. */
  function backToStageDetail() {
    if (base.viewMode === 'flashcard') {
      const deck = base.flashcardDeck
      const studied = deck.cards.filter((c) => c.completed).map((c) => c.id)
      if (deck.cards.length > 0 && studied.length > 0) void submit(deck.taskId, { knownCardIds: studied })
    }
    base.backToStageDetail()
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
  }

  return {
    ...base,
    live,
    backToStageDetail,
    openFlashcardLesson: start,
    openMatchingExercise: start,
    openQuizExercise: start,
    openBingoExercise: start,
    openFillBlankExercise: (task?: StudentStageTask) => start(task),
    /** Real data has nothing to reset: re-map it from the API. */
    resetDemo: () => replaceState((prev) => (detail ? toStudentState(detail, prev, studentName) : prev)),
    /** No demo unlocking with real data: the button opens the task instead. */
    toggleTaskComplete: (_stageId: number, taskId: string) =>
      start(base.state.stages.flatMap((s) => s.tasks).find((t) => t.id === taskId)),
  }
}
