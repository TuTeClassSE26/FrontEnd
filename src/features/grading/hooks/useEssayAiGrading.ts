import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { message } from 'antd'
import { useEffect, useState } from 'react'
import { evaluateSingleQuestionApi } from '../api/essayGrading.api'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { normalizeAiResult } from '../services/normalizeAiResult'
import { clearAnswerUnreadable, isUnreadableAiError, markAnswerUnreadable } from '../services/unreadableAnswerStore'
import type { EssayQuestionAiGradingCardProps } from '../types/essayAiCard.types'
import type { SingleQuestionEvaluationResult } from '../types/essayGrading.types'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useEssayAiGrading({ question, answer, questionIndex, attemptId, assignmentId, onAnswerChange, onCommentChange, onAiGradeSingle }: EssayQuestionAiGradingCardProps) {
  const queryClient=useQueryClient()
  const evaluate=useMutation({ mutationFn: (input: { attemptId: string; questionId: string; assignmentId?: string }) => teacherGradingApi.evaluateQuestionAi(input.attemptId, input.questionId, input.assignmentId) })
  const freeform=useMutation({ mutationFn: evaluateSingleQuestionApi })
  const save=useMutation({ mutationFn: (input: { assignmentId: string; attemptId: string; body: Parameters<typeof teacherGradingApi.saveAttemptGrades>[2] }) => teacherGradingApi.saveAttemptGrades(input.assignmentId, input.attemptId, input.body) })
  const [loadingLocal, setLoadingLocal]=useState(false)
  const [localAiResult, setLocalAiResult]=useState<SingleQuestionEvaluationResult|null>(null)
  const [isDetailsExpanded, setIsDetailsExpanded]=useState(false)
  const [isStudentAnswerExpanded, setIsStudentAnswerExpanded]=useState(false)
  // Clear local override when the parent provides new data (e.g. after a retry or polling)
  useEffect(() => {
    setLocalAiResult(null)
    if(answer.aiResult||answer.aiFeedbackJson) {
      setIsDetailsExpanded(true)
    }
  }, [answer.aiResult, answer.aiFeedbackJson, answer.score, answer.gradingStatus])

  const handleSingleGrade=async () => {
    const answerText=answer.text?.trim()||''
    const firstAttachment=answer.attachments?.[0]
    let imageUrl: string|undefined=undefined
    if(firstAttachment) {
      if(firstAttachment.kind==='images'&&firstAttachment.imageUrls?.length) {
        imageUrl=firstAttachment.imageUrls[0]
      } else if(firstAttachment.kind==='pdf'&&firstAttachment.pdfUrl) {
        imageUrl=firstAttachment.pdfUrl
      }
    }

    const hasAttachments=Boolean(answer.attachments&&answer.attachments.length>0)

    if(!answerText&&!hasAttachments) {
      message.warning(`Học sinh chưa nộp bài làm (văn bản hoặc tệp đính kèm) cho Câu ${questionIndex+1}. Không thể chấm tự động.`)
      return
    }

    if(onAiGradeSingle) {
      await onAiGradeSingle(question.questionId)
      setIsDetailsExpanded(true)
      return
    }

    setLoadingLocal(true)
    try {
      const result=attemptId
        ? await evaluate.mutateAsync({ attemptId, questionId: question.questionId, assignmentId })
        :await freeform.mutateAsync({
          assignmentId,
          questionId: question.questionId,
          questionContent: question.content,
          studentAnswerText: answerText||undefined,
          imageUrl: imageUrl||undefined,
          maxScore: question.score,
        })

      const normalizedDisplayResult=normalizeAiResult(result, question.score)
      if(!normalizedDisplayResult) throw new Error('Kết quả chấm AI không hợp lệ.')
      const awardedScore=normalizedDisplayResult.score
      const summaryText = normalizedDisplayResult.generalFeedback || normalizedDisplayResult.teacherReviewReasons?.join('\n') || ''
      const feedbackJson=JSON.stringify(result)

      if(attemptId&&assignmentId) {
        const snapshot=await queryClient.fetchQuery({ queryKey: teacherGradingQueryKeys.assignment(assignmentId), queryFn: () => teacherGradingApi.getGrading(assignmentId), staleTime: 0 })
        const student=snapshot.students.find(item => item.attemptId?.toLowerCase()===attemptId.toLowerCase())
        if(!student) throw new Error('Không tìm thấy bài nộp để lưu điểm AI.')
        await save.mutateAsync({
          assignmentId, attemptId, body: {
            expectedVersion: student.version,
            questionGrades: [{
              questionId: question.questionId, score: awardedScore, comment: summaryText,
              aiSuggestedScore: awardedScore, aiFeedbackJson: feedbackJson, gradingStatus: 'UNGRADED', gradedBy: 'AI'
            }],
          }
        })
        void queryClient.invalidateQueries({ queryKey: teacherGradingQueryKeys.assignment(assignmentId) })
      }

      setLocalAiResult(normalizedDisplayResult)
      setIsDetailsExpanded(true)

      if(onAnswerChange) {
        onAnswerChange({
          aiSuggestedScore: awardedScore,
          score: awardedScore,
          comment: summaryText,
          gradingStatus: 'UNGRADED',
          gradedBy: 'AI',
          aiFeedbackJson: feedbackJson,
          aiResult: normalizedDisplayResult,
        })
      } else {
        onCommentChange(summaryText)
      }

      setLoadingLocal(false)
      if(attemptId) clearAnswerUnreadable(attemptId, question.questionId)
      message.success(`Đã chấm xong Câu ${questionIndex+1} bằng AI!`)
    } catch(err) {
      setLoadingLocal(false)
      if(attemptId&&isUnreadableAiError(err)) markAnswerUnreadable(attemptId, question.questionId)
      message.error(getApiErrorMessage(err, `Lỗi khi chấm tự động bằng AI cho Câu ${questionIndex+1}`))
    }
  }

  return { loadingLocal, localAiResult, isDetailsExpanded, setIsDetailsExpanded, isStudentAnswerExpanded, setIsStudentAnswerExpanded, handleSingleGrade }
}
