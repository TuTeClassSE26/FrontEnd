import { useCallback, useRef, useState } from 'react'
import axios from 'axios'
import { message } from 'antd'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'

import { studentAttemptResultPath } from '@/shared/constants/routes'
import { submitStudentAttempt, getStudentAttempt } from '../../api/studentAttempts.api'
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
  const { mutateAsync: submitAttempt } = useMutation({ mutationFn: submitStudentAttempt })

  const submit = useCallback(async (timeExpired = false) => {
    if (submittingRef.current || !attemptId) return
    submittingRef.current = true
    setSubmitting(true)

    try {
      // At the deadline BE finalizes the latest committed answers; a rejected late save
      // must not prevent the timeout request from reaching the server.
      if (!timeExpired) await flushAnswers()
      const result = await submitAttempt(attemptId)
      onTerminalConfirmed?.()

      queryClient.setQueryData(studentAttemptKeys.result(attemptId), result)
      void queryClient.invalidateQueries({ predicate: (query) => query.meta?.refreshOnAttemptSubmit === true })
      void queryClient.invalidateQueries({ queryKey: studentAttemptKeys.detail(attemptId) })

      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
      navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        let completed = false
        try {
          const current = await getStudentAttempt(attemptId)
          completed = current.status !== 'InProgress'
        } catch { /* Keep the attempt editable if completion cannot be verified. */ }
        if (completed) {
          onTerminalConfirmed?.()
          if (typeof document !== 'undefined' && document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {})
          }
          void queryClient.invalidateQueries({ predicate: (query) => query.meta?.refreshOnAttemptSubmit === true })
          void queryClient.invalidateQueries({ queryKey: studentAttemptKeys.detail(attemptId) })
          navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
          return
        }
      }
      message.error(getApiErrorMessage(error, 'Không thể nộp bài. Vui lòng thử lại.'))
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [attemptId, classId, flushAnswers, navigate, onTerminalConfirmed, queryClient, submitAttempt])

  return {
    submitting,
    submitOpen,
    openSubmitModal: () => setSubmitOpen(true),
    closeSubmitModal: () => setSubmitOpen(false),
    submit,
  }
}
