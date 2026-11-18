import { useState } from 'react'
import type { LiveGameBridge } from './useLiveStudentLearningPath'
import type { GamificationItemStatus } from '@/shared/components/gamification'
import {
  initialStudentLearningPathState,
  XP_PER_CORRECT_ANSWER,
  loadStudentLearningPathState,
  saveStudentLearningPathState,
} from '../data/studentLearningPathData'
import type {
  StudentFlashcardItem,
  StudentLearningPathState,
  StudentLearningStage,
  StudentStageTask,
} from '../types/studentLearningPath.types'

export type StudentLearningPathViewMode =
  | 'overview'
  | 'stage-detail'
  | 'flashcard'
  | 'matching'
  | 'fill-blank'
  | 'quiz'
  | 'bingo'
export type StudentLearningPathMapFilter = 'all' | 'completed' | 'locked'
export type StudentLearningPathModalType = 'tasks' | 'rewards' | 'goal' | null

export function getTaskStatus(
  stage: StudentLearningStage,
  taskIndex: number,
): GamificationItemStatus {
  const task = stage.tasks[taskIndex]
  if (!task) return 'locked'
  if (task.completed) return 'completed'

  const firstUncompletedIndex = stage.tasks.findIndex((item) => !item.completed)
  if (taskIndex === firstUncompletedIndex) {
    return 'active'
  }
  return 'locked'
}

export interface StudentLearningPathOptions {
  /** Live mode: the state comes from the API (see `useLiveStudentLearningPath`) and is not saved to localStorage. */
  live?: boolean
}

export function useStudentLearningPath(options: StudentLearningPathOptions = {}) {
  const [state, setState] = useState<StudentLearningPathState>(loadStudentLearningPathState)
  const [viewMode, setViewMode] = useState<StudentLearningPathViewMode>('overview')
  const [mapFilter, setMapFilter] = useState<StudentLearningPathMapFilter>('all')
  const [activeModal, setActiveModal] = useState<StudentLearningPathModalType>(null)
  const [carouselStart, setCarouselStart] = useState<number>(0)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  /** Which part of the fill-blank game opens first (the true/false review is a part of it). */
  const [fillBlankStartMode, setFillBlankStartMode] = useState<'fill-blank' | 'true-false'>('fill-blank')
  const [taskPopupOpen, setTaskPopupOpen] = useState<boolean>(false)

  // Flashcard state (defaulting to index 2 => Card 3/10 as in mockup)
  const [activeFlashcardIndex, setActiveFlashcardIndex] = useState<number>(2)
  const [isFlashcardFlipped, setIsFlashcardFlipped] = useState<boolean>(false)
  const [isFlashcardFullscreen, setIsFlashcardFullscreen] = useState<boolean>(true)
  const [showFlashcardGuide, setShowFlashcardGuide] = useState<boolean>(false)

  const selectedStage: StudentLearningStage =
    state.stages.find((stage) => stage.id === state.selectedStageId) ?? state.stages[0]

  const firstActiveTask =
    selectedStage.tasks.find((task) => !task.completed) ??
    selectedStage.tasks[selectedStage.tasks.length - 1]

  const currentTask: StudentStageTask =
    selectedStage.tasks.find((task) => task.id === selectedTaskId) ?? firstActiveTask

  const flashcardDeck = state.flashcardDeck
  const currentFlashcard: StudentFlashcardItem =
    flashcardDeck.cards[activeFlashcardIndex] ?? flashcardDeck.cards[0]

  function updateState(next: StudentLearningPathState) {
    setState(next)
    if (!options.live) saveStudentLearningPathState(next)
  }

  function selectStage(stage: StudentLearningStage) {
    const nextActive =
      stage.tasks.find((task) => !task.completed) ?? stage.tasks[stage.tasks.length - 1]
    updateState({
      ...state,
      selectedStageId: stage.id,
    })
    setSelectedTaskId(nextActive?.id ?? null)
    const targetStart = Math.max(0, Math.min(state.stages.length - 4, stage.id - 1))
    setCarouselStart(targetStart)
    setViewMode('stage-detail')
  }

  function backToOverview() {
    setTaskPopupOpen(false)
    setViewMode('overview')
  }

  function backToStageDetail() {
    setTaskPopupOpen(false)
    setViewMode('stage-detail')
  }

  function closeTaskPopup() {
    setTaskPopupOpen(false)
  }

  function openFlashcardLesson(task?: StudentStageTask) {
    if (task) {
      setSelectedTaskId(task.id)
    }
    setTaskPopupOpen(false)
    setIsFlashcardFlipped(false)
    setIsFlashcardFullscreen(true)
    setViewMode('flashcard')
  }

  function openMatchingExercise(task?: StudentStageTask) {
    if (task) {
      setSelectedTaskId(task.id)
    }
    setTaskPopupOpen(false)
    setViewMode('matching')
  }

  function openFillBlankExercise(task?: StudentStageTask, mode: 'fill-blank' | 'true-false' = 'fill-blank') {
    if (task) {
      setSelectedTaskId(task.id)
    }
    setFillBlankStartMode(mode)
    setTaskPopupOpen(false)
    setViewMode('fill-blank')
  }

  function openQuizExercise(task?: StudentStageTask) {
    if (task) {
      setSelectedTaskId(task.id)
    }
    setTaskPopupOpen(false)
    setViewMode('quiz')
  }

  /** +10 XP for each correct answer not paid yet. `keys` identify the questions, e.g. `quiz:q1`. */
  function awardCorrectAnswers(keys: string[]) {
    const fresh = Array.from(new Set(keys)).filter((key) => !state.awardedAnswerKeys.includes(key))
    if (fresh.length === 0) return
    updateState({
      ...state,
      xp: state.xp + fresh.length * XP_PER_CORRECT_ANSWER,
      awardedAnswerKeys: [...state.awardedAnswerKeys, ...fresh],
    })
  }

  /** Grants quiz streak rewards once: adds XP and unlocks badges, and remembers them so a retry never pays twice. */
  function claimQuizRewards(steps: Array<{ id: string; xp?: number; achievementId?: string }>) {
    const fresh = steps.filter((step) => !state.claimedQuizRewardIds.includes(step.id))
    if (fresh.length === 0) return
    updateState({
      ...state,
      xp: state.xp + fresh.reduce((sum, step) => sum + (step.xp ?? 0), 0),
      rewardsReceivedCount: state.rewardsReceivedCount + fresh.length,
      claimedQuizRewardIds: [...state.claimedQuizRewardIds, ...fresh.map((step) => step.id)],
      achievements: state.achievements.map((item) =>
        fresh.some((step) => step.achievementId === item.id) ? { ...item, status: 'completed' as const } : item,
      ),
    })
  }

  function openBingoExercise(task?: StudentStageTask) {
    if (task) {
      setSelectedTaskId(task.id)
    }
    setTaskPopupOpen(false)
    setViewMode('bingo')
  }

  function selectTask(task: StudentStageTask) {
    setSelectedTaskId(task.id)
    setTaskPopupOpen(true)
  }

  function flipFlashcard() {
    const nextFlipped = !isFlashcardFlipped
    setIsFlashcardFlipped(nextFlipped)

    if (nextFlipped && currentFlashcard && !currentFlashcard.completed) {
      const updatedCards = flashcardDeck.cards.map((c, idx) =>
        idx === activeFlashcardIndex ? { ...c, completed: true } : c,
      )
      updateState({
        ...state,
        flashcardDeck: {
          ...flashcardDeck,
          cards: updatedCards,
        },
      })
    }
  }

  function selectFlashcard(index: number) {
    const bounded = Math.max(0, Math.min(flashcardDeck.cards.length - 1, index))
    setActiveFlashcardIndex(bounded)
    setIsFlashcardFlipped(false)
  }

  function prevFlashcard() {
    if (activeFlashcardIndex > 0) {
      setActiveFlashcardIndex((prev) => prev - 1)
      setIsFlashcardFlipped(false)
    }
  }

  function nextFlashcard() {
    if (activeFlashcardIndex < flashcardDeck.cards.length - 1) {
      setActiveFlashcardIndex((prev) => prev + 1)
      setIsFlashcardFlipped(false)
    }
  }

  function toggleFlashcardFullscreen() {
    setIsFlashcardFullscreen((prev) => !prev)
  }

  function toggleFlashcardGuide() {
    setShowFlashcardGuide((prev) => !prev)
  }

  function shiftCarousel(direction: 'prev' | 'next') {
    setCarouselStart((prev) => {
      if (direction === 'prev') return Math.max(0, prev - 1)
      return Math.min(Math.max(0, state.stages.length - 4), prev + 1)
    })
  }

  function toggleTaskComplete(stageId: number, taskId: string) {
    const nextStages = state.stages.map((stage) => {
      if (stage.id !== stageId) return stage
      const updatedTasks = stage.tasks.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed, score: !task.completed ? '9,0/10' : undefined }
          : task,
      )
      const completedCount = updatedTasks.filter((t) => t.completed).length
      const isStageDone = completedCount >= stage.totalCount
      return {
        ...stage,
        tasks: updatedTasks,
        completedCount,
        variant: isStageDone ? ('completed' as const) : stage.variant,
      }
    })

    const updatedStage = nextStages.find((s) => s.id === stageId)
    const nextUncompleted = updatedStage?.tasks.find((t) => !t.completed)
    if (nextUncompleted) {
      setSelectedTaskId(nextUncompleted.id)
    }

    const completedTasks = nextStages.reduce((sum, s) => sum + s.completedCount, 0)
    const overallProgressPercent = Math.round((completedTasks / state.tasksTotal) * 100)
    const completedStagesCount = nextStages.filter((s) => s.completedCount >= s.totalCount).length
    const chestUnlocked = completedStagesCount === nextStages.length

    const nextAchievements = state.achievements.map((ach) => {
      if (ach.id === 'ach-1') {
        const s1 = nextStages[0]
        return {
          ...ach,
          status:
            s1.completedCount >= s1.totalCount
              ? ('completed' as const)
              : s1.completedCount > 0
                ? ('active' as const)
                : ('locked' as const),
        }
      }
      if (ach.id === 'ach-2') {
        return {
          ...ach,
          status: completedTasks >= 3 ? ('completed' as const) : ('locked' as const),
        }
      }
      if (ach.id === 'ach-3') {
        return {
          ...ach,
          status: completedTasks >= 4 ? ('completed' as const) : ('locked' as const),
        }
      }
      if (ach.id === 'ach-4') {
        return {
          ...ach,
          status: completedStagesCount >= 2 ? ('completed' as const) : ('locked' as const),
        }
      }
      return ach
    })

    updateState({
      ...state,
      stages: nextStages,
      achievements: nextAchievements,
      completedTasksTotal: Math.max(8, completedTasks),
      overallProgressPercent: Math.max(32, overallProgressPercent),
      completedStagesCount: Math.max(1, completedStagesCount),
      earnedMedalsCount: Math.max(2, completedStagesCount),
      chestUnlocked,
    })
  }

  function resetDemo() {
    updateState(initialStudentLearningPathState)
    setSelectedTaskId(null)
    setActiveFlashcardIndex(2)
    setIsFlashcardFlipped(false)
    setActiveModal(null)
  }

  return {
    state,
    /** Replaces the whole state (live mode maps API data into it). */
    replaceState: setState,
    viewMode,
    setViewMode,
    backToOverview,
    backToStageDetail,
    openFlashcardLesson,
    openMatchingExercise,
    openFillBlankExercise,
    openBingoExercise,
    fillBlankStartMode,
    openQuizExercise,
    claimQuizRewards,
    awardCorrectAnswers,
    taskPopupOpen,
    setTaskPopupOpen,
    closeTaskPopup,
    selectedStage,
    currentTask,
    selectTask,
    /** Forgets the picked task, so the first unfinished task of the stage becomes current again. */
    clearTaskSelection: () => setSelectedTaskId(null),
    flashcardDeck,
    currentFlashcard,
    activeFlashcardIndex,
    setActiveFlashcardIndex,
    isFlashcardFlipped,
    isFlashcardFullscreen,
    showFlashcardGuide,
    flipFlashcard,
    selectFlashcard,
    prevFlashcard,
    nextFlashcard,
    toggleFlashcardFullscreen,
    toggleFlashcardGuide,
    carouselStart,
    shiftCarousel,
    mapFilter,
    setMapFilter,
    activeModal,
    setActiveModal,
    selectStage,
    toggleTaskComplete,
    resetDemo,
  }
}

/** `live` is set only by useLiveStudentLearningPath (real API data). */
export type StudentLearningPathFlow = ReturnType<typeof useStudentLearningPath> & { live?: LiveGameBridge }
