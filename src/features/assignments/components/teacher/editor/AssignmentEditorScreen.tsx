import { Alert, message } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useActiveQuestionByScroll } from '../../../hooks/teacher/useActiveQuestionByScroll'
import { useAssignmentQuestionDrafts } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { assignmentScoreBounds, ASSIGNMENT_MAX_SCORED_QUESTIONS } from '../../../utils/assignmentScoreDistribution'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { QuestionEditor } from './QuestionEditor'
import { StudentQuestionPreview } from './StudentQuestionPreview'
import { AssignmentSourceDocument } from './AssignmentSourceDocument'
import { FormulaComposer } from './FormulaComposer'
import { useAssignmentFullscreen } from '../../../hooks/teacher/useAssignmentFullscreen'
import './assignment-source-editor.css'

export type SaveAllAssignmentDrafts = () => Promise<boolean>

interface AssignmentEditorScreenProps {
  sourceEditing?: boolean
  review: AssignmentReview
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores?: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
}

export function AssignmentEditorScreen({ review, onDirtyChange, onSave, onSaveScores = async () => undefined, onRegisterSaveAll, sourceEditing = false }: AssignmentEditorScreenProps) {
  const fullscreen = useAssignmentFullscreen()
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
  const draftFlow = useAssignmentQuestionDrafts({ questions: review.questions, onDirtyChange, onSave, onSaveScores })
  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(() => review.questions.map((question) => question.questionId), [review.questions])
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const { containerRef, registerQuestion, activateQuestion } = useActiveQuestionByScroll({
    questionIds,
    activeId: activeQuestion?.questionId ?? '',
    onActiveChange: setActiveId,
  })

  useEffect(() => {
    if (!questionIds.length) setActiveId('')
    else if (!questionIds.includes(activeId)) setActiveId(questionIds[0])
  }, [activeId, questionIds])

  const saveAllForTransition = useCallback(async () => {
    const result = await draftFlow.saveAll()
    if (result.success) return true
    const firstFailed = result.failedIds[0]
    if (firstFailed) activateQuestion(firstFailed, true)
    void message.error(`Không thể lưu ${result.failedIds.length} câu hỏi. Vui lòng kiểm tra lại.`)
    return false
  }, [activateQuestion, draftFlow])

  useEffect(() => {
    onRegisterSaveAll(saveAllForTransition)
    return () => onRegisterSaveAll(null)
  }, [onRegisterSaveAll, saveAllForTransition])

  const moveTo = (index: number) => {
    const question = draftFlow.drafts[index]
    if (question) activateQuestion(question.questionId, true)
  }

  if (!draftFlow.drafts.length) return <div className="teacher-exam-import__review-layout"><Alert type="info" message="Không có câu hỏi để chỉnh sửa." /></div>

  const content = (
    <div className={`teacher-exam-import__review-layout${previewCollapsed ? ' is-preview-collapsed' : ''}`}>
      {sourceEditing ? <AssignmentSourceDocument url={review.previewPdfUrl} collapsed={previewCollapsed} onToggle={() => setPreviewCollapsed((current) => !current)} /> : <StudentQuestionPreview
        question={activeQuestion}
        collapsed={previewCollapsed}
        isFirst={activeIndex <= 0}
        isLast={activeIndex === draftFlow.drafts.length - 1}
        onToggleCollapsed={() => setPreviewCollapsed((current) => !current)}
        onPrevious={() => moveTo(activeIndex - 1)}
        onNext={() => moveTo(activeIndex + 1)}
      />}
      <section className="teacher-exam-import__review-workspace" aria-label="Danh sách câu hỏi chỉnh sửa">
        {sourceEditing && <nav className="assignment-source-editor__navigator" aria-label="Điều hướng câu hỏi">{draftFlow.drafts.map((question, index) => <button type="button" key={question.questionId} aria-current={question.questionId === activeId} onClick={() => moveTo(index)}>{index + 1}</button>)}</nav>}
        {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
        <div ref={containerRef} className="teacher-exam-import__question-editor-list">
          {draftFlow.drafts.map((question) => {
            const record = draftFlow.records[question.questionId]
            const active = question.questionId === activeQuestion?.questionId
            return (
              <article
                key={question.questionId}
                ref={registerQuestion(question.questionId)}
                data-question-id={question.questionId}
                className={`teacher-exam-import__question-card${active ? ' is-active' : ''}`}
                onFocusCapture={() => activateQuestion(question.questionId)}
                onPointerDown={() => activateQuestion(question.questionId)}
              >
                <QuestionEditor
                  richEditing={sourceEditing}
                  question={question}
                  dirty={record?.dirty ?? false}
                  isSaving={record?.saving ?? false}
                  errorMessage={record?.error ?? null}
                  onChange={(draft) => draftFlow.updateDraft(question.questionId, draft)}
                  onScoreChange={(score) => draftFlow.updateScore(question.questionId, score)}
                  scoreMin={scoreBounds?.min}
                  scoreMax={scoreBounds?.max}
                  scoreDisabled={!scoreBounds}
                  onSave={async () => {
                    const saved = await draftFlow.saveOne(question.questionId)
                    if (saved) void message.success(`Đã lưu câu ${question.orderIndex}.`)
                  }}
                />
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
  return sourceEditing ? <div ref={fullscreen.ref} className={`assignment-source-editor${fullscreen.expanded ? ' is-expanded' : ''}`}>
    <header><strong>Chỉnh sửa đề · Đối chiếu đề gốc</strong><button type="button" onClick={() => void fullscreen.toggle()}>{fullscreen.isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</button></header>
    <FormulaComposer>{content}</FormulaComposer>
  </div> : content
}
