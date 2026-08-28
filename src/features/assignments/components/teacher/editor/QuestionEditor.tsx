import { CheckOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, Input, InputNumber, Radio } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { AssignmentRichContent } from '../../common/AssignmentRichContent'
import type {
  AssignmentQuestion,
  AssignmentQuestionOption,
  AssignmentQuestionSelectionMode,
  UpdateAssignmentQuestionInput,
} from '../../../types/assignmentQuestion.types'
import { hasRichAssignmentContent } from '../../../utils/assignmentQuestionPresentation'

interface QuestionEditorProps {
  question: AssignmentQuestion
  isSaving: boolean
  errorMessage: string | null
  onDirtyChange: (dirty: boolean) => void
  onSave: (input: UpdateAssignmentQuestionInput) => Promise<void>
}

function getInitialSelectionMode(question: AssignmentQuestion): AssignmentQuestionSelectionMode {
  return question.selectionMode ?? (question.options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE')
}

export function QuestionEditor({ question, isSaving, errorMessage, onDirtyChange, onSave }: QuestionEditorProps) {
  const [content, setContent] = useState(question.content)
  const [score, setScore] = useState(question.score ?? 0)
  const [options, setOptions] = useState<AssignmentQuestionOption[]>(question.options)
  const [explanation, setExplanation] = useState(question.explanation ?? '')
  const [selectionMode, setSelectionMode] = useState<AssignmentQuestionSelectionMode>(getInitialSelectionMode(question))

  useEffect(() => {
    setContent(question.content)
    setScore(question.score ?? 0)
    setOptions(question.options)
    setExplanation(question.explanation ?? '')
    setSelectionMode(getInitialSelectionMode(question))
  }, [question])

  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const dirty = useMemo(() => (
    content !== question.content
    || score !== (question.score ?? 0)
    || JSON.stringify(options) !== JSON.stringify(question.options)
    || explanation !== (question.explanation ?? '')
    || (isMultipleChoice && selectionMode !== getInitialSelectionMode(question))
  ), [content, explanation, isMultipleChoice, options, question, score, selectionMode])

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  const correctCount = options.filter((item) => item.isCorrect).length
  const valid = content.trim().length > 0 && score > 0 && (isMultipleChoice
    ? options.length >= 2
      && options.every((item) => item.content.trim())
      && (selectionMode === 'MULTIPLE' ? correctCount >= 2 : correctCount === 1)
    : true)

  const setCorrect = (optionId: string) => {
    setOptions((current) => current.map((item) => selectionMode === 'MULTIPLE'
      ? item.optionId === optionId ? { ...item, isCorrect: !item.isCorrect } : item
      : { ...item, isCorrect: item.optionId === optionId }))
  }

  const changeSelectionMode = (mode: AssignmentQuestionSelectionMode) => {
    setSelectionMode(mode)
    if (mode === 'SINGLE') setOptions((current) => current.map((item) => ({ ...item, isCorrect: false })))
  }

  const updateOption = (optionId: string, value: string) => {
    setOptions((current) => current.map((item) => item.optionId === optionId ? { ...item, content: value } : item))
  }

  const save = () => onSave({
    questionType: isMultipleChoice ? 'MCQ' : 'ESSAY',
    selectionMode: isMultipleChoice ? selectionMode : undefined,
    orderIndex: question.orderIndex ?? 0,
    content: content.trim(),
    score,
    options: isMultipleChoice
      ? options.map((item, index) => ({ ...item, content: item.content.trim(), orderIndex: item.orderIndex || index + 1 }))
      : [],
    explanation: explanation.trim() || null,
  })

  return (
    <div className="teacher-exam-import__editor">
      <div className="teacher-exam-import__editor-meta">
        <span className={`is-${(question.type ?? 'MULTIPLE_CHOICE').toLowerCase()}`}>{isMultipleChoice ? 'Trắc nghiệm' : 'Tự luận'}</span>
      </div>

      <label>
        Nội dung câu hỏi
        <Input.TextArea value={content} autoSize={{ minRows: 3, maxRows: 7 }} onChange={(event) => setContent(event.target.value)} />
      </label>
      {hasRichAssignmentContent(content) && (
        <div className="teacher-exam-import__rich-preview">
          <span>Xem trước nội dung</span>
          <AssignmentRichContent content={content} imageKey={question.imageKey} imageUrl={question.imageUrl} />
        </div>
      )}

      <label className="teacher-exam-import__score">
        Điểm
        <InputNumber min={0.25} max={999.99} step={0.25} value={score} onChange={(value) => setScore(value ?? 0)} />
      </label>

      {isMultipleChoice && (
        <>
          <div className="teacher-exam-import__answer-mode">
            <strong>Kiểu đáp án</strong>
            <Radio.Group value={selectionMode} onChange={(event) => changeSelectionMode(event.target.value)}>
              <Radio value="SINGLE">Một đáp án</Radio>
              <Radio value="MULTIPLE">Nhiều đáp án</Radio>
            </Radio.Group>
          </div>
          <div className="teacher-exam-import__options">
            <strong>Lựa chọn và đáp án đúng</strong>
            {options.map((option, index) => (
              <label key={option.optionId} className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
                {selectionMode === 'MULTIPLE'
                  ? <Checkbox checked={option.isCorrect} onChange={() => setCorrect(option.optionId)} />
                  : <Radio checked={option.isCorrect} onChange={() => setCorrect(option.optionId)} />}
                <span>{option.label ?? String.fromCharCode(65 + index)}</span>
                <Input value={option.content} onChange={(event) => updateOption(option.optionId, event.target.value)} />
                {option.isCorrect && <CheckOutlined />}
                {hasRichAssignmentContent(option.content) && <AssignmentRichContent className="teacher-exam-import__option-preview" content={option.content} />}
              </label>
            ))}
          </div>
        </>
      )}

      <label>
        {isMultipleChoice ? 'Lời giải' : 'Hướng dẫn hoặc đáp án mẫu'}
        <Input.TextArea
          value={explanation}
          autoSize={{ minRows: 2, maxRows: 6 }}
          placeholder={isMultipleChoice ? 'Nhập lời giải hoặc giải thích đáp án...' : 'Nhập hướng dẫn chấm hoặc đáp án mẫu (không bắt buộc)...'}
          onChange={(event) => setExplanation(event.target.value)}
        />
      </label>

      {!valid && <Alert type="warning" showIcon title={isMultipleChoice
        ? selectionMode === 'MULTIPLE'
          ? 'Điền đủ nội dung và chọn ít nhất hai đáp án đúng.'
          : 'Điền đủ nội dung và chọn đúng một đáp án.'
        : 'Câu tự luận cần có nội dung và điểm lớn hơn 0.'} />}
      {errorMessage && <Alert type="error" showIcon title={errorMessage} />}
      <Button type="primary" icon={<SaveOutlined />} loading={isSaving} disabled={!dirty || !valid} onClick={() => void save()}>
        Lưu thay đổi
      </Button>
    </div>
  )
}
