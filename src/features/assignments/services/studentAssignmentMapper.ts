import type { Assignment, AssignmentPrimaryAction, StudentAssignmentListItem, StudentAssignmentState } from '../types/assignment.types'
import type { StudentExamSummaryResponse } from '../types/studentExamApi.types'
import { resolveStudentExamAction } from './studentAssignmentAction'

const actionByStatus: Record<StudentAssignmentState['status'], AssignmentPrimaryAction> = {
  not_started: 'start',
  in_progress: 'continue',
  submitted: 'result',
  graded: 'score',
  expired: 'none',
  locked: 'none',
}

export function mapStudentAssignments(assignments: readonly Assignment[], states: readonly StudentAssignmentState[]): StudentAssignmentListItem[] {
  const stateByAssignment = new Map(states.map((state) => [state.assignmentId, state]))
  return assignments.map((assignment) => {
    const state = stateByAssignment.get(assignment.assignmentId) ?? { assignmentId: assignment.assignmentId, status: 'not_started' as const }
    return { ...assignment, ...state, primaryAction: actionByStatus[state.status] }
  })
}

export function mapStudentExam(exam: StudentExamSummaryResponse, now = Date.now()): StudentAssignmentListItem {
  const { status, primaryAction } = resolveStudentExamAction({
    attemptStatus: exam.attemptStatus,
    availableFrom: exam.availableFrom,
    availableUntil: exam.availableUntil,
    hasAttempt: Boolean(exam.latestAttemptId),
    now,
  })

  return {
    assignmentId: exam.examId,
    classId: exam.classId,
    title: exam.name,
    description: exam.description ?? undefined,
    type: 'multiple_choice',
    topic: exam.subjectName || exam.className,
    deadline: exam.availableUntil ?? exam.availableFrom,
    durationMinutes: exam.durationMinutes ?? 45,
    questionCount: exam.questionCount,
    totalScore: exam.totalScore ?? 0,
    createdAt: exam.availableFrom,
    publicationStatus: 'published',
    status,
    attemptId: exam.latestAttemptId ?? undefined,
    primaryAction,
    allowViewScore: exam.allowViewScore,
    allStudentsCompleted: exam.allStudentsCompleted,
  }
}

export function mapStudentExamList(exams: readonly StudentExamSummaryResponse[], now = Date.now()) {
  return exams.map((exam) => mapStudentExam(exam, now))
}
