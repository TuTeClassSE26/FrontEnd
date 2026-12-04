import { useRef, useState } from 'react'
import { message } from 'antd'
import axios from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { startStudentAttempt } from '@/features/submissions'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { ROUTES, studentAttemptPath, studentAttemptResultPath } from '@/shared/constants/routes'
import { getStudentExams } from '../../api/studentAssignments.api'
import { mapStudentExamList } from '../../services/studentAssignmentMapper'
import type { StudentAssignmentListItem } from '../../types/assignment.types'
import { studentAssignmentKeys } from '../studentAssignmentQueryKeys'

/**
 * Opens a student's assignment the way its primary action says:
 * the result once submitted, otherwise starts or resumes the attempt.
 */
export function useOpenStudentAssignment() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const startMutation = useMutation({ mutationFn: startStudentAttempt })
  const starting = useRef(new Set<string>())
  const [busyAssignmentId, setBusyAssignmentId] = useState<string | null>(null)

  /** Resolves true once the student has been sent to the attempt or result page. */
  const open = async (assignment: StudentAssignmentListItem): Promise<boolean> => {
    if (assignment.primaryAction === 'result' || assignment.primaryAction === 'score') {
      if (!assignment.attemptId) return false
      navigate(studentAttemptResultPath(assignment.attemptId, assignment.classId))
      return true
    }
    if (assignment.primaryAction !== 'start' && assignment.primaryAction !== 'continue') return false
    if (starting.current.has(assignment.assignmentId)) return false
    starting.current.add(assignment.assignmentId)
    setBusyAssignmentId(assignment.assignmentId)
    try {
      if (typeof document !== 'undefined' && document.documentElement.requestFullscreen && !document.fullscreenElement) {
        void document.documentElement.requestFullscreen().catch(() => {})
      }
      const attemptId = assignment.primaryAction === 'continue' && assignment.attemptId
        ? assignment.attemptId
        : (await startMutation.mutateAsync(assignment.assignmentId)).attemptId
      navigate(studentAttemptPath(assignment.assignmentId, attemptId, assignment.classId))
      return true
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        await client.invalidateQueries({ queryKey: studentAssignmentKeys.list(assignment.classId) })
      }
      message.error(getApiErrorMessage(error, 'Không thể bắt đầu bài thi.'))
      return false
    } finally {
      starting.current.delete(assignment.assignmentId)
      setBusyAssignmentId((current) => current === assignment.assignmentId ? null : current)
    }
  }

  return { open, busyAssignmentId }
}

/**
 * Opens an assignment known only by id (e.g. from a session's homework list).
 * When it cannot be started right now, shows it highlighted in the assignment list instead.
 */
export function useOpenStudentAssignmentById() {
  const client = useQueryClient()
  const navigate = useNavigate()
  const { open, busyAssignmentId } = useOpenStudentAssignment()
  const [loadingId, setLoadingId] = useState<string | null>(null)

  /** Resolves true once the student has been sent to another page. */
  const openById = async (classId: string, assignmentId: string): Promise<boolean> => {
    if (!classId || loadingId) return false
    const listPath = `${ROUTES.studentAssignments}?classId=${encodeURIComponent(classId)}&assignmentId=${encodeURIComponent(assignmentId)}`
    setLoadingId(assignmentId)
    try {
      const exams = await client.fetchQuery({
        queryKey: studentAssignmentKeys.list(classId),
        queryFn: () => getStudentExams(classId),
        staleTime: 0,
      })
      const assignment = mapStudentExamList(exams).find((item) => item.assignmentId === assignmentId)
      if (assignment && assignment.primaryAction !== 'none') return await open(assignment)
      navigate(listPath)
      return true
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không thể mở bài tập.'))
      return false
    } finally {
      setLoadingId(null)
    }
  }

  return { open: openById, busyAssignmentId: loadingId ?? busyAssignmentId }
}
