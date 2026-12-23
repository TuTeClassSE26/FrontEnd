import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { startAppHub, subscribeEssayBatchCompleted } from '@/services/realtime/appHubConnection'
import { useMutation } from '@tanstack/react-query'
import { message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { markAnswerUnreadable } from '../services/unreadableAnswerStore'
import {
  acknowledgeBatchAiQueue,
  captureBatchAiBaseline,
  expireBatchAiGradingPending,
  failBatchAiGradingPending,
  getBatchAiGradingAssignmentId,
  getBatchAiGradingError,
  getBatchAiGradingState,
  handleBatchAiGradingEvent,
  isBatchAiGradingCompleted,
  isBatchAiGradingPending,
  isBatchAiOperationCurrent,
  markBatchAiGradingPending,
  reconcileBatchAiResults,
  subscribeBatchAiGradingStore,
} from '../services/batchAiGradingStore'
import type { TeacherGradingViewData } from '../types/teacherGrading.types'

export function useBatchAiGrading(props: { data: TeacherGradingViewData; onRefreshData?: (silent?: boolean) => void }) {
  const mutation=useMutation({ mutationFn: teacherGradingApi.batchGradeAi })
  const [isBatchModalOpen, setIsBatchModalOpen]=useState(false)
  const [isBatchRunning, setIsBatchRunning]=useState(() => isBatchAiGradingPending(props.data.assignmentId))
  const [isBatchCompleted, setIsBatchCompleted]=useState(() => isBatchAiGradingCompleted(props.data.assignmentId))
  const [batchState, setBatchState]=useState(() => getBatchAiGradingState(props.data.assignmentId))
  const [batchError, setBatchError]=useState(() => getBatchAiGradingError(props.data.assignmentId))
  const [batchProgress, setBatchProgress]=useState(0)
  const [batchTotal, setBatchTotal]=useState(0)
  const ownerRef=useRef({ assignmentId: props.data.assignmentId, active: true })
  ownerRef.current.assignmentId=props.data.assignmentId
  useEffect(() => {
    ownerRef.current.active=true
    return () => { ownerRef.current.active=false }
  }, [props.data.assignmentId])

  // SignalR: listen for batch essay grading completion
  useEffect(() => {
    void startAppHub()
    const unsub=subscribeEssayBatchCompleted((payload) => {
      const pAssignmentId=getBatchAiGradingAssignmentId(payload)
      if(pAssignmentId&&props.data.assignmentId&&pAssignmentId.toLowerCase()!==String(props.data.assignmentId).toLowerCase()) {
        return
      }

      const event=handleBatchAiGradingEvent(props.data.assignmentId, payload)
      if(event.error) { setBatchError(event.error); message.warning(event.error) }
      props.onRefreshData?.(true)
    })
    return () => { unsub() }
  }, [props.data.assignmentId, props.onRefreshData])

  useEffect(() => {
    setBatchState(getBatchAiGradingState(props.data.assignmentId))
    setBatchError(getBatchAiGradingError(props.data.assignmentId))
    setIsBatchRunning(isBatchAiGradingPending(props.data.assignmentId))
    setIsBatchCompleted(isBatchAiGradingCompleted(props.data.assignmentId))
    return subscribeBatchAiGradingStore(() => {
      setBatchState(getBatchAiGradingState(props.data.assignmentId))
      setBatchError(getBatchAiGradingError(props.data.assignmentId))
      setIsBatchRunning(isBatchAiGradingPending(props.data.assignmentId))
      setIsBatchCompleted(isBatchAiGradingCompleted(props.data.assignmentId))
    })
  }, [props.data.assignmentId])

  useEffect(() => {
    if(!isBatchRunning) return
    const result=reconcileBatchAiResults(props.data.assignmentId, props.data)
    setBatchProgress(result.completedStudents)
    setBatchTotal(result.totalStudents)
    if(!isBatchAiGradingPending(props.data.assignmentId)) return
    const timer=window.setInterval(() => {
      if(expireBatchAiGradingPending(props.data.assignmentId)) return
      props.onRefreshData?.(true)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [isBatchRunning, props.data, props.onRefreshData])

  const showBatchCompleted=!isBatchRunning&&isBatchCompleted

  const startBatchJob=async () => {
    if(isBatchAiGradingPending(props.data.assignmentId)) return
    setIsBatchRunning(true)
    setIsBatchCompleted(false)
    setIsBatchModalOpen(false)
    setBatchProgress(0)
    const operation=markBatchAiGradingPending(props.data.assignmentId)
    captureBatchAiBaseline(props.data.assignmentId, props.data, operation)
    message.info(`Đã gửi ${props.data.students.length} bài nộp vào hàng đợi chấm bài tự động. Tiến trình đang xử lý...`)

    try {
      const result=await mutation.mutateAsync(props.data.assignmentId)
      if(!isBatchAiOperationCurrent(props.data.assignmentId, operation)) return
      // Unreadable answers are per-student: flag them on the question map and tell the teacher, but keep grading the rest.
      result.skippedUnreadableAnswers?.forEach((item) => markAnswerUnreadable(item.attemptId, item.questionId))
      if(result.warningMessage) message.warning({ content: result.warningMessage, duration: 8 })
      acknowledgeBatchAiQueue(props.data.assignmentId, result.totalEssayQuestionsQueued, operation, undefined, result.totalSubmissionsQueued)
      if(result.totalSubmissionsQueued===0) {
        failBatchAiGradingPending(props.data.assignmentId, operation)
        return
      }
      if(!ownerRef.current.active||ownerRef.current.assignmentId!==props.data.assignmentId) return
      setBatchTotal(result.totalSubmissionsQueued)
      setIsBatchRunning(true)
      setIsBatchCompleted(false)
      message.success(`Đã đưa ${result.totalSubmissionsQueued} bài nộp (${result.totalEssayQuestionsQueued} câu tự luận) vào hàng đợi chấm AI.`)
      try {
        await props.onRefreshData?.(true)
      } catch {
        if(ownerRef.current.active) message.warning('Đã gửi yêu cầu chấm AI nhưng chưa tải được kết quả. Tiến trình vẫn được theo dõi.')
      }
    } catch(err) {
      if(!isBatchAiOperationCurrent(props.data.assignmentId, operation)) return
      failBatchAiGradingPending(props.data.assignmentId, operation)
      if(!ownerRef.current.active||ownerRef.current.assignmentId!==props.data.assignmentId) return
      setIsBatchRunning(false)
      message.error(getApiErrorMessage(err, 'Không thể khởi tạo tiến trình chấm bài tự động cả lớp.'))
    }
  }

  return { isBatchModalOpen, setIsBatchModalOpen, isBatchRunning, batchState, batchError, batchProgress, batchTotal, showBatchCompleted, startBatchJob }
}
