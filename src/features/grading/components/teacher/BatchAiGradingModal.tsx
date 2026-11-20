import { AiCreditEstimate, useAiCreditEstimate } from '@/features/subscriptions'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { CheckCircleFilled, ThunderboltOutlined, WarningFilled } from '@ant-design/icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Space, message } from 'antd'
import { useEffect } from 'react'
import { rubricGeneratingStore, useRubricGenerating } from '../../services/rubricGeneratingStore'
import { generateRubricsBatchApi } from '../../api/essayGrading.api'
import { teacherGradingApi } from '../../api/teacherGrading.api'
import { teacherGradingQueryKeys } from '../../hooks/teacherGradingQueryKeys'
import { pendingRubricReviewStore, usePendingRubricReview } from '../../services/pendingRubricReviewStore'

interface BatchAiGradingModalProps {
  open: boolean
  assignmentId: string
  submissionCount: number
  loading?: boolean
  onCancel: () => void
  onStart: () => void
}

const credits = (value: number) => Math.round(value).toLocaleString('vi-VN')

export function BatchAiGradingModal({
  open,
  assignmentId,
  submissionCount,
  loading = false,
  onCancel,
  onStart,
}: BatchAiGradingModalProps) {
  const grading = useQuery({
    queryKey: teacherGradingQueryKeys.assignment(assignmentId),
    queryFn: () => teacherGradingApi.getGrading(assignmentId),
    enabled: open && Boolean(assignmentId),
    staleTime: 0,
  })
  const generating = useRubricGenerating(assignmentId)
  const queryClient = useQueryClient()
  const pending = usePendingRubricReview(assignmentId)
  // When generation finishes the review dialog is requested; close this one so they do not stack.
  useEffect(() => {
    if (open && pending.open) onCancel()
  }, [open, pending.open, onCancel])

  const allQuestions = grading.data?.questions ?? []
  const essay = allQuestions
    .map((question, index) => ({
      questionId: question.questionId,
      label: `Câu ${index + 1}`,
      content: question.content,
      score: question.score,
      hasRubric: question.hasRubric !== false,
      isEssay: String(question.questionType).toUpperCase() === 'ESSAY',
    }))
    .filter((question) => question.isEssay)
  const withRubric = essay.filter((question) => question.hasRubric)
  const missing = essay.filter((question) => !question.hasRubric)
  const unreviewed = pending.ids.length > 0

  const gradeNow = useAiCreditEstimate('EssayGrading', withRubric.length)
  const gradeAll = useAiCreditEstimate('EssayGrading', essay.length)
  const generate = useAiCreditEstimate('RubricBatchGenerate', missing.length)
  const gradeNowTotal = (gradeNow.estimate?.estimatedCredits ?? 0) * submissionCount
  const gradeAllTotal = (gradeAll.estimate?.estimatedCredits ?? 0) * submissionCount
  const generateTotal = generate.estimate?.estimatedCredits ?? 0
  const available = generate.estimate?.available ?? gradeNow.estimate?.available ?? null
  const canAffordGradeNow = withRubric.length === 0 || available === null ? withRubric.length === 0 : available >= gradeNowTotal
  const canAffordGenerate = available !== null && available >= generateTotal
  // Generation holds its credits first; grading is held once the rubrics are locked.
  const canAffordBoth = available !== null && available >= Math.max(generateTotal, gradeAllTotal)

  const startGenerating = async () => {
    if (generating || missing.length === 0) return
    const ids = missing.map((question) => question.questionId)
    // Mark as running first so the trigger button spins immediately; the request itself is queued server-side.
    rubricGeneratingStore.start(assignmentId, ids, queryClient)
    try {
      await generateRubricsBatchApi({ assignmentId, questionIds: ids })
    } catch (error) {
      rubricGeneratingStore.cancel(assignmentId)
      void message.error(getApiErrorMessage(error, 'Không thể gửi yêu cầu tạo barem.'))
    }
  }

  if (!open) return null

  const busy = loading || generating
  const nothingToGrade = essay.length === 0

  return (
    <>
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 1050, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)' }}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onCancel()
        }}
      >
        <div
          style={{ background: '#fffdfb', border: '1px solid #efd8b6', borderRadius: 20, padding: '28px 28px 20px', width: 480, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', boxShadow: '0 20px 50px rgba(7,61,123,.16)' }}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
        >
          <Space style={{ color: '#073d7b', fontFamily: 'var(--tc-font-heading)', fontSize: 18, width: '100%', justifyContent: 'center', paddingBottom: 12, marginBottom: 16, borderBottom: '1px solid #efd8b6' }}>
            <strong style={{ fontWeight: 800 }}>Chấm tự động cả lớp</strong>
          </Space>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#fffaf1', padding: '16px 12px', borderRadius: 10, border: '1px solid #efd8b6', marginBottom: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>Số bài nộp</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#073d7b' }}>{submissionCount} học sinh</div>
            </div>
            <div style={{ textAlign: 'center', borderLeft: '1px solid #efd8b6' }}>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>Câu tự luận</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#073d7b' }}>
                {grading.isLoading ? 'Đang tải...' : `${essay.length} câu/bài`}
              </div>
            </div>
          </div>

          {grading.isError ? (
            <div role="alert" style={{ color: '#b91c1c', fontSize: 13, marginBottom: 12 }}>
              Không tải được danh sách câu hỏi. Hãy đóng và mở lại.
            </div>
          ) : null}

          {!grading.isLoading && !nothingToGrade ? (
            <div style={{ display: 'grid', gap: 8, marginBottom: 16, fontSize: 14 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <CheckCircleFilled style={{ color: '#16a34a', marginTop: 3 }} />
                <span>
                  <strong>{withRubric.length} câu đã có barem</strong>
                  {withRubric.length > 0 ? ` (${withRubric.map((question) => question.label).join(', ')})` : ''}
                </span>
              </div>
              {missing.length > 0 ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <WarningFilled style={{ color: '#d97706', marginTop: 3 }} />
                  <span>
                    <strong>{missing.length} câu chưa có barem</strong> ({missing.map((question) => question.label).join(', ')}) — sẽ được chừa lại khi chấm, hãy tạo barem hoặc chấm thủ công.
                  </span>
                </div>
              ) : null}
              {unreviewed ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 10px', color: '#92400e', fontSize: 13 }}>
                  <span style={{ flex: 1 }}>{pending.ids.length} barem vừa tạo chưa được duyệt.</span>
                  <Button
                    size="small"
                    onClick={() => {
                      pendingRubricReviewStore.setOpen(assignmentId, true)
                      onCancel()
                    }}
                  >
                    Duyệt ngay
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {!grading.isLoading && !nothingToGrade ? (
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px', fontSize: 13, marginBottom: 12, display: 'grid', gap: 4 }}>
              {withRubric.length > 0 ? (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Chấm {withRubric.length} câu × {submissionCount} bài</span>
                  <strong>≈ {credits(gradeNowTotal)} điểm</strong>
                </div>
              ) : null}
              {missing.length > 0 ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tạo barem cho {missing.length} câu</span>
                    <strong>≈ {credits(generateTotal)} điểm</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                    <span>Nếu tạo barem rồi chấm đủ {essay.length} câu</span>
                    <span>≈ {credits(generateTotal + gradeAllTotal)} điểm</span>
                  </div>
                </>
              ) : null}
              <div style={{ color: '#6b7280' }}>
                Điểm được tạm giữ khi bắt đầu và chỉ trừ theo lượng AI dùng thực tế; phần dư được trả lại khi xong.
                {available !== null ? ` Số dư hiện tại: ${credits(available)} điểm.` : ''}
              </div>
            </div>
          ) : null}

          {!grading.isLoading && !nothingToGrade ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: '#fffaf1', border: '1px solid #efd8b6', borderRadius: 8, padding: '8px 10px', fontSize: 13, color: '#92400e', marginBottom: 12 }}>
              <WarningFilled style={{ color: '#d97706', marginTop: 3 }} />
              <span>Bài làm trống hoặc không nhận diện được của từng học sinh sẽ được bỏ qua và báo lại sau khi gửi chấm; các bài khác vẫn được chấm.</span>
            </div>
          ) : null}

          {missing.length > 0 && !canAffordGenerate && !grading.isLoading ? (
            <AiCreditEstimate estimate={generate.estimate} />
          ) : null}
          {withRubric.length > 0 && !canAffordGradeNow && !grading.isLoading ? (
            <AiCreditEstimate estimate={gradeNow.estimate ? { ...gradeNow.estimate, estimatedCredits: gradeNowTotal } : undefined} />
          ) : null}

          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                onCancel()
              }}
              style={{ padding: '6px 18px', borderRadius: 10, fontWeight: 600, border: '1px solid #efd8b6', background: '#fffaf1', cursor: 'pointer' }}
            >
              {generating ? 'Đóng' : 'Hủy'}
            </button>

            {missing.length > 0 ? (
              <Button
                type={withRubric.length > 0 ? 'default' : 'primary'}
                style={withRubric.length > 0 ? { borderRadius: 10, fontWeight: 600, borderColor: '#073d7b', color: '#073d7b' } : { borderRadius: 10, fontWeight: 600, background: '#ea580c', borderColor: '#ea580c' }}
                loading={generating}
                disabled={loading || !canAffordGenerate || grading.isLoading}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  void startGenerating()
                }}
              >
                {generating ? 'Đang tạo barem...' : `Tạo barem cho ${missing.length} câu`}
              </Button>
            ) : null}

            {withRubric.length > 0 ? (
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                loading={loading}
                disabled={busy || !canAffordGradeNow || grading.isLoading}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onStart()
                }}
                style={{ background: '#ea580c', borderColor: '#ea580c', borderRadius: 10, fontWeight: 600, padding: '0 24px' }}
              >
                {missing.length > 0 ? `Chấm ${withRubric.length} câu có barem` : 'Bắt đầu'}
              </Button>
            ) : null}
          </div>
          {generating ? (
            <div style={{ textAlign: 'center', color: '#6b7280', fontSize: 12, marginTop: 8 }}>
              Bạn có thể đóng cửa sổ. Bấm “Duyệt barem” khi tạo xong để xem lại.            </div>
          ) : null}
          {missing.length > 0 && withRubric.length > 0 && !canAffordBoth && canAffordGenerate ? (
            <div style={{ textAlign: 'center', color: '#6b7280', fontSize: 12, marginTop: 8 }}>
              Số dư có thể chưa đủ để tạo barem rồi chấm đủ cả {essay.length} câu trong một lần.
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
