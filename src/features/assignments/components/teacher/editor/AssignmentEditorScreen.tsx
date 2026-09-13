import { CheckOutlined, EditOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Alert, Button, Splitter, message } from 'antd'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAssignmentQuestionDrafts } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { assignmentScoreBounds, ASSIGNMENT_MAX_SCORED_QUESTIONS } from '../../../utils/assignmentScoreDistribution'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { OriginalExamPreview } from './OriginalExamPreview'
import { QuestionEditor } from './QuestionEditor'
import { ReviewQuestionPicker, ReviewQuestionStatus } from './ReviewQuestionPicker'
import { StudentQuestionPreview } from './StudentQuestionPreview'

export type SaveAllAssignmentDrafts = () => Promise<boolean>
type WorkspaceMode = 'preview' | 'edit'

interface AssignmentEditorScreenProps {
  review: AssignmentReview
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores?: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
}

export function AssignmentEditorScreen({ review, onDirtyChange, onSave, onSaveScores = async () => undefined, onRegisterSaveAll }: AssignmentEditorScreenProps) {
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [sourceCollapsed, setSourceCollapsed] = useState(false)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview')
  const draftFlow = useAssignmentQuestionDrafts({ questions: review.questions, onDirtyChange, onSave, onSaveScores })
  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(() => review.questions.map((question) => question.questionId), [review.questions])
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const activeRecord = activeQuestion ? draftFlow.records[activeQuestion.questionId] : undefined
  const records = Object.values(draftFlow.records)
  const saveState = {
    saving: records.some((record) => record.saving),
    dirty: records.some((record) => record.dirty),
    error: activeRecord?.error ?? records.find((record) => record.error)?.error ?? null,
  }

  useEffect(() => {
    if (!questionIds.length) setActiveId('')
    else if (!questionIds.includes(activeId)) setActiveId(questionIds[0])
  }, [activeId, questionIds])

  const saveAllForTransition = useCallback(async () => {
    const result = await draftFlow.saveAll()
    if (result.success) return true
    const firstFailed = result.failedIds[0]
    if (firstFailed) {
      setActiveId(firstFailed)
      setWorkspaceMode('edit')
    }
    void message.error(`Không thể lưu ${result.failedIds.length} câu hỏi. Vui lòng kiểm tra lại.`)
    return false
  }, [draftFlow])

  useEffect(() => {
    onRegisterSaveAll(saveAllForTransition)
    return () => onRegisterSaveAll(null)
  }, [onRegisterSaveAll, saveAllForTransition])

  const selectQuestion = (questionId: string) => {
    if (activeId && activeId !== questionId) void draftFlow.flushQuestion(activeId)
    setActiveId(questionId)
  }

  const moveTo = (index: number) => {
    const question = draftFlow.drafts[index]
    if (question) selectQuestion(question.questionId)
  }

  if (!draftFlow.drafts.length) return <div className="teacher-exam-import__review-layout"><Alert type="info" message="Không có câu hỏi để chỉnh sửa." /></div>

  const sourcePane = (
    <OriginalExamPreview
      fileName={review.originalFileName}
      previewUrl={review.previewPdfUrl}
      pageNumber={activeQuestion?.pageNumber}
      collapsed={sourceCollapsed}
      onToggleCollapsed={() => setSourceCollapsed((current) => !current)}
    />
  )

  const workspacePane = (
    <section className="teacher-exam-import__review-workspace" aria-label="Xem trước và chỉnh sửa câu hỏi">
      <header className="teacher-exam-import__workspace-head">
        <div className="teacher-exam-import__workspace-status-slot">
          {activeQuestion ? <ReviewQuestionStatus question={activeQuestion} /> : null}
        </div>
        <div className="teacher-exam-import__workspace-nav">
          <Button
            aria-label="Câu trước"
            disabled={activeIndex <= 0}
            icon={<LeftOutlined />}
            onClick={() => moveTo(activeIndex - 1)}
          />
          <ReviewQuestionPicker
            questions={draftFlow.drafts}
            activeId={activeId}
            onSelect={selectQuestion}
          />
          <Button
            aria-label="Câu tiếp theo"
            disabled={activeIndex === draftFlow.drafts.length - 1}
            icon={<RightOutlined />}
            onClick={() => moveTo(activeIndex + 1)}
          />
        </div>
        <div className="teacher-exam-import__workspace-actions">
          <EditorSaveIndicator dirty={saveState.dirty} saving={saveState.saving} error={saveState.error} />
          {workspaceMode === 'preview'
            ? <Button type="primary" icon={<EditOutlined aria-hidden />} onClick={() => setWorkspaceMode('edit')}>Sửa</Button>
            : <Button icon={<CheckOutlined aria-hidden />} onClick={() => setWorkspaceMode('preview')}>Xong</Button>}
        </div>
      </header>
      {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
      {workspaceMode === 'preview' || !activeQuestion ? (
        <StudentQuestionPreview
          question={activeQuestion}
          onChange={activeQuestion ? (draft) => draftFlow.updateDraft(activeQuestion.questionId, draft) : undefined}
        />
      ) : (
        <div className="teacher-exam-import__workspace-body">
          <article className="teacher-exam-import__question-card is-active" data-question-id={activeQuestion.questionId}>
            <QuestionEditor
              question={activeQuestion}
              errorMessage={activeRecord?.error ?? null}
              onChange={(draft) => draftFlow.updateDraft(activeQuestion.questionId, draft)}
              onScoreChange={(score) => draftFlow.updateScore(activeQuestion.questionId, score)}
              scoreMin={scoreBounds?.min}
              scoreMax={scoreBounds?.max}
              scoreDisabled={!scoreBounds}
            />
          </article>
        </div>
      )}
    </section>
  )

  const wrapPanes = (content: ReactNode) => (
    <div className={`teacher-exam-import__review-layout${sourceCollapsed ? ' is-source-collapsed' : ''}`}>
      {content}
    </div>
  )

  if (sourceCollapsed) return wrapPanes(<>{sourcePane}{workspacePane}</>)

  return wrapPanes(
    <Splitter className="teacher-exam-import__splitter">
      <Splitter.Panel defaultSize="42%" min="280" max="72%">
        {sourcePane}
      </Splitter.Panel>
      <Splitter.Panel min="360">
        {workspacePane}
      </Splitter.Panel>
    </Splitter>,
  )
}
