import { useCallback, useRef, useState } from 'react'
import axios from 'axios'
import { message } from 'antd'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAssignmentKeys } from '@/features/assignments'
import { studentAttemptResultPath } from '@/shared/constants/routes'
import { submitStudentAttempt } from '../../api/studentAttempts.api'
import { studentAttemptKeys } from '../submissionQueryKeys'

export interface UseSubmitAttemptOptions {
  attemptId: string
  classId: string
  flushAnswers: () => Promise<void>
  onTerminalConfirmed?: () => void
}

export function useSubmitAttempt({
  attemptId,
  classId,
  flushAnswers,
  onTerminalConfirmed,
}: UseSubmitAttemptOptions) {
  const [submitting, setSubmitting] = useState(false)
  const [submitOpen, setSubmitOpen] = useState(false)
  const submittingRef = useRef(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const submit = useCallback(async () => {
    if (submittingRef.current || !attemptId) return
    submittingRef.current = true
    setSubmitting(true)

    try {
      await flushAnswers()
      const result = await submitStudentAttempt(attemptId)
      onTerminalConfirmed?.()

      queryClient.setQueryData(studentAttemptKeys.result(attemptId), result)
      void queryClient.invalidateQueries({ queryKey: studentAssignmentKeys.all })
      void queryClient.invalidateQueries({ queryKey: studentAttemptKeys.detail(attemptId) })

      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
      navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        onTerminalConfirmed?.()
        if (typeof document !== 'undefined' && document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {})
        }
        void queryClient.invalidateQueries({ queryKey: studentAssignmentKeys.all })
        void queryClient.invalidateQueries({ queryKey: studentAttemptKeys.detail(attemptId) })
        navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
        return
      }
      message.error(getApiErrorMessage(error, 'Không thể nộp bài. Vui lòng thử lại.'))
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [attemptId, classId, flushAnswers, navigate, onTerminalConfirmed, queryClient])

  return {
    submitting,
    submitOpen,
    openSubmitModal: () => setSubmitOpen(true),
    closeSubmitModal: () => setSubmitOpen(false),
    submit,
  }
}
