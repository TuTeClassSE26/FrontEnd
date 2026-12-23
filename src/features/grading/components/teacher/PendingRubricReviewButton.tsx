import { FileSearchOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Button } from 'antd'
import { useEffect } from 'react'
import { teacherGradingApi } from '../../api/teacherGrading.api'
import { teacherGradingQueryKeys } from '../../hooks/teacherGradingQueryKeys'
import { pendingRubricReviewStore, usePendingRubricReview } from '../../services/pendingRubricReviewStore'
import { BatchRubricReviewModal, type ReviewQuestion } from './BatchRubricReviewModal'

interface PendingRubricReviewButtonProps {
  assignmentId: string
  size?: 'small' | 'middle'
  /** Starts class-wide AI grading; called by "Chốt & chấm cả lớp". */
  onStartGrading: () => void
}

/**
 * Entry point back into the rubric review: shows only while AI-drafted rubrics await review, and hosts
 * the review dialog so it can be reopened after the grading modal was closed (or the page reloaded).
 */
export function PendingRubricReviewButton({ assignmentId, size = 'middle', onStartGrading }: PendingRubricReviewButtonProps) {
  const pending = usePendingRubricReview(assignmentId)
  const hasPending = pending.ids.length > 0
  const grading = useQuery({
    queryKey: teacherGradingQueryKeys.assignment(assignmentId),
    queryFn: () => teacherGradingApi.getGrading(assignmentId),
    enabled: hasPending && Boolean(assignmentId),
  })

  const questions: ReviewQuestion[] = (grading.data?.questions ?? [])
    .map((question, index) => ({
      questionId: question.questionId,
      label: `Câu ${index + 1}`,
      content: question.content,
      score: question.score,
    }))
    .filter((question) => pending.ids.includes(question.questionId))

  // Forget ids whose question no longer exists, so a deleted question cannot block the review forever.
  useEffect(() => {
    if (!grading.data) return
    const known = new Set(grading.data.questions.map((question) => question.questionId))
    const gone = pending.ids.filter((id) => !known.has(id))
    if (gone.length > 0) pendingRubricReviewStore.remove(assignmentId, gone)
  }, [assignmentId, grading.data, pending.ids])

  if (!hasPending) return null

  return (
    <>
      <Button
        size={size}
        icon={<FileSearchOutlined />}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          pendingRubricReviewStore.setOpen(assignmentId, true)
        }}
        style={{ borderRadius: 10, fontWeight: 600, borderColor: '#ea580c', color: '#ea580c', background: '#fff7ed' }}
      >
        Duyệt barem ({pending.ids.length})
      </Button>
      <BatchRubricReviewModal
        open={pending.open && questions.length > 0}
        assignmentId={assignmentId}
        questions={questions}
        onClose={() => pendingRubricReviewStore.setOpen(assignmentId, false)}
        onConfirmed={(startGrading) => {
          pendingRubricReviewStore.clear(assignmentId)
          void grading.refetch()
          if (startGrading) onStartGrading()
        }}
      />
    </>
  )
}
