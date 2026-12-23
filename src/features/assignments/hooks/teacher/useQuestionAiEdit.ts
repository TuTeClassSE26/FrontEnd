import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import type { QuestionAiEdit, RequestQuestionAiEditInput } from '../../types/assignmentReview.types'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

const POLL_MS = 1_000
const TIMEOUT_MS = 90_000

const inFlight = (status?: QuestionAiEdit['status']) => status === 'queued' || status === 'processing'

export function useQuestionAiEdit(jobId?: string) {
  const [editId, setEditId] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const startedAtRef = useRef<number | null>(null)

  useEffect(() => {
    setEditId(null)
    setSubmitError(null)
    setTimedOut(false)
    startedAtRef.current = null
  }, [jobId])

  const query = useQuery({
    queryKey: assignmentQueryKeys.questionAiEdit(jobId ?? '', editId ?? ''),
    queryFn: () => assignmentImportApi.getQuestionAiEdit(jobId!, editId!),
    enabled: Boolean(jobId && editId),
    refetchInterval: (current) => {
      if (timedOut) return false
      return inFlight(current.state.data?.status) ? POLL_MS : false
    },
    retry: false,
  })

  useEffect(() => {
    if (!editId || !inFlight(query.data?.status)) return
    const startedAt = startedAtRef.current ?? Date.now()
    startedAtRef.current = startedAt
    const remaining = TIMEOUT_MS - (Date.now() - startedAt)
    if (remaining <= 0) {
      setTimedOut(true)
      return
    }
    const timer = window.setTimeout(() => setTimedOut(true), remaining)
    return () => window.clearTimeout(timer)
  }, [editId, query.data?.status])

  /** Resume polling an edit started before a reload (its result is kept on the server). */
  const resume = useCallback((id: string) => {
    setSubmitError(null)
    setTimedOut(false)
    startedAtRef.current = Date.now()
    setEditId(id)
  }, [])

  const reset = useCallback(() => {
    setEditId(null)
    setSubmitError(null)
    setTimedOut(false)
    startedAtRef.current = null
  }, [])

  const request = useCallback(async (questionId: string, input: RequestQuestionAiEditInput) => {
    if (!jobId) return
    setSubmitError(null)
    setTimedOut(false)
    setSubmitting(true)
    try {
      const accepted = await assignmentImportApi.requestQuestionAiEdit(jobId, questionId, input)
      startedAtRef.current = Date.now()
      setEditId(accepted.editId)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Không gửi được yêu cầu cho AI.')
    } finally {
      setSubmitting(false)
    }
  }, [jobId])

  const status = query.data?.status
  const pending = submitting || Boolean(editId && !timedOut && (!status || inFlight(status)))
  const errorMessage = timedOut
    ? 'AI đang xử lý quá lâu. Hãy thử gửi lại.'
    : submitError ?? (status === 'failed' ? (query.data?.errorMessage ?? 'AI không thể chỉnh câu hỏi này.') : null)

  return {
    editId,
    request,
    resume,
    reset,
    pending,
    status,
    warning: query.data?.warning ?? null,
    errorMessage,
    proposedQuestion: status === 'completed' ? query.data?.proposedQuestion ?? null : null,
    needsVisual: status === 'completed' && Boolean(query.data?.needsVisual),
    figureSource: status === 'completed' ? query.data?.figureSource ?? null : null,
    // Older results carry no action: a needed figure is then redrawn, as before.
    figureAction: status === 'completed'
      ? query.data?.figureAction ?? (query.data?.needsVisual ? 'redraw' : 'none')
      : 'none',
    figurePreviewUrl: status === 'completed' ? query.data?.figurePreviewUrl ?? null : null,
  }
}
