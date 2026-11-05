import { useState } from 'react'
import {
  initialStudentLearningPathState,
  loadStudentLearningPathState,
  saveStudentLearningPathState,
} from '../data/studentLearningPathData'
import type {
  StudentLearningPathState,
  StudentLearningStage,
} from '../types/studentLearningPath.types'

export type StudentLearningPathMapFilter = 'all' | 'completed' | 'locked'
export type StudentLearningPathModalType = 'tasks' | 'rewards' | 'goal' | null

export function useStudentLearningPath() {
  const [state, setState] = useState<StudentLearningPathState>(loadStudentLearningPathState)
  const [mapFilter, setMapFilter] = useState<StudentLearningPathMapFilter>('all')
  const [activeModal, setActiveModal] = useState<StudentLearningPathModalType>(null)

  const selectedStage: StudentLearningStage =
    state.stages.find((stage) => stage.id === state.selectedStageId) ?? state.stages[0]

  function updateState(next: StudentLearningPathState) {
    setState(next)
    saveStudentLearningPathState(next)
  }

  function selectStage(stage: StudentLearningStage) {
    updateState({
      ...state,
      selectedStageId: stage.id,
    })
    setActiveModal('tasks')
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

    const completedTasks = nextStages.reduce((sum, s) => sum + s.completedCount, 0)
    const overallProgressPercent = Math.round((completedTasks / state.tasksTotal) * 100)
    const completedStagesCount = nextStages.filter((s) => s.completedCount >= s.totalCount).length
    const chestUnlocked = completedStagesCount === nextStages.length

    updateState({
      ...state,
      stages: nextStages,
      completedTasksTotal: completedTasks,
      overallProgressPercent,
      completedStagesCount: Math.max(1, completedStagesCount),
      chestUnlocked,
    })
  }

  function resetDemo() {
    updateState(initialStudentLearningPathState)
    setActiveModal(null)
  }

  return {
    state,
    selectedStage,
    mapFilter,
    setMapFilter,
    activeModal,
    setActiveModal,
    selectStage,
    toggleTaskComplete,
    resetDemo,
  }
}

export type StudentLearningPathFlow = ReturnType<typeof useStudentLearningPath>

