import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import {
  acknowledgeBatchAiQueue,
  captureBatchAiBaseline,
  expireBatchAiGradingPending,
  failBatchAiGradingPending,
  getBatchAiGradingState,
  isBatchAiGradingCompleted,
  isBatchAiGradingPending,
  isBatchAiOperationCurrent,
  markBatchAiGradingPending,
  reconcileBatchAiResults,
  subscribeBatchAiGradingStore,
} from '../services/batchAiGradingStore'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useAssignmentBatchAi(assignment: {
  assignmentId: string
  status: string
  submittedCount: number
}) {
  const client = useQueryClient()
  const batchMutation = useMutation({
    mutationFn: teacherGradingApi.batchGradeAi,
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: teacherGradingQueryKeys.assignment(assignment.assignmentId),
      }),
  })
  const loadGrading = () =>
    client.fetchQuery({
      queryKey: teacherGradingQueryKeys.assignment(assignment.assignmentId),
      queryFn: () => teacherGradingApi.getGrading(assignment.assignmentId),
      staleTime: 0,
    })
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [isAiPending, setIsAiPending] = useState(() =>
    isBatchAiGradingPending(assignment.assignmentId),
  )
  const [isAiCompleted, setIsAiCompleted] = useState(() =>
    isBatchAiGradingCompleted(assignment.assignmentId),
  )
  const [progress, setProgress] = useState<{
    completed: number
    total: number
  } | null>(null)
  const [essayQuestionCount, setEssayQuestionCount] = useState<number | null>(
    null,
  )
  const ownerRef = useRef({
    assignmentId: assignment.assignmentId,
    active: true,
  })
  ownerRef.current.assignmentId = assignment.assignmentId
  useEffect(() => {
    ownerRef.current.active = true
    return () => {
      ownerRef.current.active = false
    }
  }, [assignment.assignmentId])
  const batchJustStartedRef = useRef(false)
  const canBatchGradeAi =
    assignment.status === 'PUBLISHED' && assignment.submittedCount > 0
  const showCompleted = !isAiPending && isAiCompleted
  const [batchState, setBatchState] = useState(() =>
    getBatchAiGradingState(assignment.assignmentId),
  )

  useEffect(() => {
    setBatchState(getBatchAiGradingState(assignment.assignmentId))
    setIsAiPending(isBatchAiGradingPending(assignment.assignmentId))
    setIsAiCompleted(isBatchAiGradingCompleted(assignment.assignmentId))
    return subscribeBatchAiGradingStore(() => {
      setBatchState(getBatchAiGradingState(assignment.assignmentId))
      setIsAiPending(isBatchAiGradingPending(assignment.assignmentId))
      setIsAiCompleted(isBatchAiGradingCompleted(assignment.assignmentId))
    })
  }, [assignment.assignmentId])

  const grading = useQuery({
    queryKey: teacherGradingQueryKeys.assignment(assignment.assignmentId),
    queryFn: () => teacherGradingApi.getGrading(assignment.assignmentId),
    enabled: isAiPending,
    refetchInterval: isAiPending ? 4000 : false,
    retry: false,
  })
  useEffect(() => {
    if (!isAiPending || !grading.data) return
    const result = reconcileBatchAiResults(
      assignment.assignmentId,
      grading.data,
    )
    setProgress({ completed: result.completed, total: result.total })
  }, [assignment.assignmentId, isAiPending, grading.data])
  useEffect(() => {
    if (!isAiPending) return
    const expire = () => {
      expireBatchAiGradingPending(assignment.assignmentId)
    }
    const timer = window.setInterval(expire, 4000)
    return () => window.clearInterval(timer)
  }, [assignment.assignmentId, isAiPending])

  const startBatchAiGrade = async () => {
    if (isBatchAiGradingPending(assignment.assignmentId)) return
    batchJustStartedRef.current = true
    setIsAiModalOpen(false)
    setIsAiPending(true)
    setIsAiCompleted(false)
    const operation = markBatchAiGradingPending(assignment.assignmentId)
    try {
      captureBatchAiBaseline(
        assignment.assignmentId,
        await loadGrading(),
        operation,
      )
      if (!isBatchAiOperationCurrent(assignment.assignmentId, operation)) return
      const result = await batchMutation.mutateAsync(assignment.assignmentId)
      if (!isBatchAiOperationCurrent(assignment.assignmentId, operation)) return
      acknowledgeBatchAiQueue(
        assignment.assignmentId,
        result.totalEssayQuestionsQueued,
        operation,
      )
      if (result.totalSubmissionsQueued === 0)
        failBatchAiGradingPending(assignment.assignmentId, operation)
      if (
        !ownerRef.current.active ||
        ownerRef.current.assignmentId !== assignment.assignmentId
      )
        return
      setIsAiCompleted(false)
      batchJustStartedRef.current = false
      void message.success(
        `Đã đưa ${result.totalSubmissionsQueued} bài nộp (${result.totalEssayQuestionsQueued} câu tự luận) vào hàng đợi chấm AI.`,
      )
    } catch (error) {
      if (!isBatchAiOperationCurrent(assignment.assignmentId, operation)) return
      failBatchAiGradingPending(assignment.assignmentId, operation)
      if (
        !ownerRef.current.active ||
        ownerRef.current.assignmentId !== assignment.assignmentId
      )
        return
      batchJustStartedRef.current = false
      setIsAiPending(false)
      void message.error(
        getApiErrorMessage(error, 'Không thể khởi tạo chấm tự động bằng AI.'),
      )
    }
  }

  const openBatchAiModal = async () => {
    setIsAiModalOpen(true)
    if (essayQuestionCount != null) return
    try {
      const grading = await loadGrading()
      const count = grading.questions.filter(
        (question) => String(question.questionType).toUpperCase() === 'ESSAY',
      ).length
      setEssayQuestionCount(count)
    } catch (error) {
      setEssayQuestionCount(0)
      void message.error(
        getApiErrorMessage(error, 'Không tải được số câu tự luận.'),
      )
    }
  }

  return {
    isAiModalOpen,
    setIsAiModalOpen,
    isAiPending,
    progress,
    essayQuestionCount,
    canBatchGradeAi,
    showCompleted,
    batchState,
    startBatchAiGrade,
    openBatchAiModal,
  }
}
