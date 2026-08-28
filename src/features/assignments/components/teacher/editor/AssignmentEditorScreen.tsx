import { Alert, message } from 'antd'
import { useMemo, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { getAssignmentQuestionLabel } from '../../../utils/assignmentQuestionPresentation'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { QuestionEditor } from './QuestionEditor'
import { QuestionNavigator } from './QuestionNavigator'
import { StudentQuestionPreview } from './StudentQuestionPreview'

interface AssignmentEditorScreenProps {
  review: AssignmentReview
  isSaving: boolean
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<void>
  onRefreshPreview?: () => Promise<unknown>
}

export function AssignmentEditorScreen({ review, isSaving, onDirtyChange, onSave, onRefreshPreview }: AssignmentEditorScreenProps) {
  const first = review.questions[0]
  const [selectedId, setSelectedId] = useState(first?.questionId ?? '')
  const [dirty, setDirty] = useState(false)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const selected = useMemo(() => review.questions.find((item) => item.questionId === selectedId) ?? first, [first, review.questions, selectedId])
  const selectedIndex = selected ? review.questions.findIndex((item) => item.questionId === selected.questionId) : -1

  const setDirtyState = (value: boolean) => { setDirty(value); onDirtyChange(value) }
  const select = (question: AssignmentQuestion) => {
    if (question.questionId === selected?.questionId) return
    if (dirty && !window.confirm('Câu hỏi hiện tại có thay đổi chưa lưu. Bạn có muốn bỏ thay đổi?')) return
    setSelectedId(question.questionId); setDirtyState(false); setSaveError(null)
  }
  const save = async (input: UpdateAssignmentQuestionInput) => {
    if (!selected) return
    setSaveError(null)
    try { await onSave(selected.questionId, input); setDirtyState(false); void message.success('Đã lưu thay đổi câu hỏi.') }
    catch (error) { setSaveError(getApiErrorMessage(error, 'Không thể lưu thay đổi.')) }
  }

  return <div className={`teacher-exam-import__review-layout${previewCollapsed ? ' is-preview-collapsed' : ''}`}>
    <StudentQuestionPreview
      question={selected}
      collapsed={previewCollapsed}
      previewUrl={review.previewPdfUrl}
      blocks={review.blocks}
      issues={review.reviewIssues}
      isFirst={selectedIndex <= 0}
      isLast={selectedIndex < 0 || selectedIndex === review.questions.length - 1}
      onToggleCollapsed={() => setPreviewCollapsed((current) => !current)}
      onPrevious={() => { if (selectedIndex > 0) select(review.questions[selectedIndex - 1]) }}
      onNext={() => { if (selectedIndex >= 0 && selectedIndex < review.questions.length - 1) select(review.questions[selectedIndex + 1]) }}
      onRefreshPreview={onRefreshPreview}
    />
    <section className="teacher-exam-import__review-workspace">
      <QuestionNavigator questions={review.questions} selectedId={selected?.questionId ?? ''} onSelect={select} />
      {selected ? <section className="teacher-exam-import__question-panel"><header><div><span>{getAssignmentQuestionLabel(selected).toUpperCase()}</span><h2>Kiểm tra và chỉnh sửa</h2></div><EditorSaveIndicator dirty={dirty} saving={isSaving} /></header>
        <QuestionEditor question={selected} isSaving={isSaving} errorMessage={saveError} onDirtyChange={setDirtyState} onSave={save} />
      </section> : <Alert type="info" message="Không có câu hỏi để chỉnh sửa." />}
    </section>
  </div>
}
