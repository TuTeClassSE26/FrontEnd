import { CheckOutlined, DeleteOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, Input, InputNumber, Radio } from 'antd'
import type {
  AssignmentQuestionDraft,
  AssignmentQuestionDraftOption,
  AssignmentQuestionSelectionMode,
  AssignmentQuestionType,
} from '../../../types/assignmentQuestion.types'
import { isAssignmentQuestionValid } from '../../../utils/assignmentValidation'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { lazy, Suspense } from 'react'

const AssignmentRichTextEditor = lazy(() => import('./AssignmentRichTextEditor').then((module) => ({ default: module.AssignmentRichTextEditor })))

interface QuestionEditorProps {
  richEditing?: boolean
  question: AssignmentQuestionDraft
  dirty: boolean
  isSaving: boolean
  errorMessage: string | null
  onChange: (question: AssignmentQuestionDraft) => void
  onScoreChange?: (score: number) => void
  scoreMin?: number
  scoreMax?: number
  scoreDisabled?: boolean
  onSave: () => Promise<unknown>
}

let draftOptionSequence = 0
const createOption = (questionId: string, index: number): AssignmentQuestionDraftOption => ({
  optionId: '',
  clientKey: `${questionId}-option-${++draftOptionSequence}`,
  label: String.fromCharCode(65 + index),
  content: '',
  isCorrect: false,
  orderIndex: index + 1,
})

export function QuestionEditor({ question, dirty, isSaving, errorMessage, onChange, onScoreChange, scoreMin = 0.1, scoreMax = 10, scoreDisabled = false, onSave, richEditing = false }: QuestionEditorProps) {
  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const valid = isAssignmentQuestionValid(question)
  const change = (patch: Partial<AssignmentQuestionDraft>) => onChange({ ...question, ...patch })

  const changeType = (type: AssignmentQuestionType) => {
    if (type === question.type) return
    if (type === 'ESSAY') {
      change({
        type,
        preservedMcqOptions: question.options,
        preservedMcqExplanation: question.explanation ?? '',
        options: [],
        explanation: '',
      })
      return
    }
    const options = question.preservedMcqOptions.length >= 2
      ? question.preservedMcqOptions
      : Array.from({ length: 4 }, (_, index) => createOption(question.questionId, index))
    change({
      type,
      options,
      explanation: question.preservedMcqExplanation,
      selectionMode: options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE',
    })
  }

  const changeSelectionMode = (selectionMode: AssignmentQuestionSelectionMode) => change({
    selectionMode,
    options: selectionMode === 'SINGLE'
      ? question.options.map((option) => ({ ...option, isCorrect: false }))
      : question.options,
  })

  const updateOptions = (options: AssignmentQuestionDraftOption[]) => {
    const normalized = options.map((option, index) => ({ ...option, label: String.fromCharCode(65 + index), orderIndex: index + 1 }))
    change({ options: normalized, preservedMcqOptions: normalized })
  }

  const setCorrect = (clientKey: string) => updateOptions(question.options.map((option) => question.selectionMode === 'MULTIPLE'
    ? option.clientKey === clientKey ? { ...option, isCorrect: !option.isCorrect } : option
    : { ...option, isCorrect: option.clientKey === clientKey }))

  return (
    <div className="teacher-exam-import__editor">
      <header className="teacher-exam-import__question-card-header">
        <strong>Câu {question.orderIndex}</strong>
        <div className="teacher-exam-import__question-type" role="group" aria-label={`Loại câu ${question.orderIndex}`}>
          <button type="button" className={isMultipleChoice ? 'is-active' : ''} aria-pressed={isMultipleChoice} onClick={() => changeType('MULTIPLE_CHOICE')}>Trắc nghiệm</button>
          <button type="button" className={!isMultipleChoice ? 'is-active' : ''} aria-pressed={!isMultipleChoice} onClick={() => changeType('ESSAY')}>Tự luận</button>
        </div>
        <label className="teacher-exam-import__score">
          <span>Điểm</span>
          <InputNumber aria-label={`Điểm câu ${question.orderIndex}`} min={scoreMin} max={scoreMax} step={0.1} precision={1} disabled={scoreDisabled} value={question.score} onChange={(score) => {
            if (typeof score === 'number') (onScoreChange ?? ((value) => change({ score: value })))(score)
          }} />
        </label>
        <EditorSaveIndicator dirty={dirty} saving={isSaving} />
      </header>

      {richEditing ? <div>
        Nội dung câu hỏi
        <Suspense fallback={<span>Đang tải trình soạn thảo…</span>}>
          <AssignmentRichTextEditor label={`Nội dung câu ${question.orderIndex}`} value={question.content} onChange={(content) => change({ content })} />
        </Suspense>
      </div> : <label>
        Nội dung câu hỏi
        <Input.TextArea value={question.content} rows={2} placeholder="Nhập nội dung câu hỏi" onChange={(event) => change({ content: event.target.value })} />
      </label>}

      {question.imageUrl && (
        <div className="teacher-exam-import__existing-image">
          <span>Ảnh minh họa</span>
          <AssignmentRichContent content="" imageKey={question.imageKey} imageUrl={question.imageUrl} />
        </div>
      )}

      {isMultipleChoice ? (
        <>
          <div className="teacher-exam-import__answer-mode">
            <strong>Kiểu đáp án</strong>
            <Radio.Group value={question.selectionMode} onChange={(event) => changeSelectionMode(event.target.value)}>
              <Radio value="SINGLE">Một đáp án</Radio>
              <Radio value="MULTIPLE">Nhiều đáp án</Radio>
            </Radio.Group>
          </div>
          <div className="teacher-exam-import__options">
            <strong>Lựa chọn và đáp án đúng</strong>
            {question.options.map((option, index) => (
              <div key={option.clientKey} className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
                {question.selectionMode === 'MULTIPLE'
                  ? <Checkbox aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />
                  : <Radio aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />}
                <span>{option.label ?? String.fromCharCode(65 + index)}</span>
                {richEditing ? <Suspense fallback={<span>Đang tải trình soạn thảo…</span>}><AssignmentRichTextEditor label={`Phương án ${option.label} câu ${question.orderIndex}`} value={option.content} onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))} /></Suspense> : <Input aria-label={`Phương án ${option.label || String.fromCharCode(65 + index)}`} value={option.content} onChange={(event) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content: event.target.value } : item))} />}
                {option.isCorrect ? <CheckOutlined /> : <span />}
                <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa phương án ${option.label || String.fromCharCode(65 + index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
              </div>
            ))}
            <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createOption(question.questionId, question.options.length)])}>
              Thêm phương án
            </Button>
          </div>
        </>
      ) : null}

      {isMultipleChoice && !richEditing && (
        <label>
          Lời giải
          <Input.TextArea
            aria-label="Lời giải"
            value={question.explanation ?? ''}
            rows={2}
            placeholder="Nhập lời giải hoặc giải thích đáp án..."
            onChange={(event) => change({ explanation: event.target.value, preservedMcqExplanation: event.target.value })}
          />
        </label>
      )}

      {!valid && <Alert type="warning" showIcon title={isMultipleChoice
        ? question.selectionMode === 'MULTIPLE'
          ? 'Điền đủ nội dung và chọn ít nhất hai đáp án đúng.'
          : 'Điền đủ nội dung và chọn đúng một đáp án.'
        : 'Câu tự luận cần có nội dung và điểm lớn hơn 0.'} />}
      {errorMessage && <Alert type="error" showIcon title={errorMessage} />}
      <Button type="primary" icon={<SaveOutlined />} loading={isSaving} disabled={!dirty || !valid} onClick={() => void onSave()}>
        Lưu câu {question.orderIndex}
      </Button>
    </div>
  )
}
