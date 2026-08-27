import { CheckOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, Button, Input, InputNumber, Radio } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import type {
  AssignmentQuestion,
  AssignmentQuestionOption,
  UpdateAssignmentQuestionInput,
} from '../../../types/assignmentQuestion.types'

interface QuestionEditorProps {
  question: AssignmentQuestion
  isSaving: boolean
  errorMessage: string | null
  onDirtyChange: (dirty: boolean) => void
  onSave: (input: UpdateAssignmentQuestionInput) => Promise<void>
}

export function QuestionEditor({ question, isSaving, errorMessage, onDirtyChange, onSave }: QuestionEditorProps) {
  const [content, setContent] = useState(question.content)
  const [score, setScore] = useState(question.score ?? 0)
  const [options, setOptions] = useState<AssignmentQuestionOption[]>(question.options)
  const [explanation, setExplanation] = useState(question.explanation ?? '')

  useEffect(() => {
    setContent(question.content)
    setScore(question.score ?? 0)
    setOptions(question.options)
    setExplanation(question.explanation ?? '')
  }, [question])

  const dirty = useMemo(() => (
    content !== question.content
    || score !== (question.score ?? 0)
    || JSON.stringify(options) !== JSON.stringify(question.options)
    || explanation !== (question.explanation ?? '')
  ), [content, explanation, options, question, score])

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const correctCount = options.filter((item) => item.isCorrect).length
  const valid = isMultipleChoice && content.trim().length > 0
    && score > 0
    && options.length >= 2 && options.every((item) => item.content.trim()) && correctCount === 1

  const setCorrect = (optionId: string) => {
    setOptions((current) => current.map((item) => ({ ...item, isCorrect: item.optionId === optionId })))
  }

  const updateOption = (optionId: string, value: string) => {
    setOptions((current) => current.map((item) => (
      item.optionId === optionId ? { ...item, content: value } : item
    )))
  }

  const save = () => onSave({
    orderIndex: question.orderIndex ?? 0,
    content: content.trim(),
    score,
    options: options.map((item, index) => ({ ...item, content: item.content.trim(), orderIndex: item.orderIndex || index + 1 })),
    explanation: explanation.trim() || null,
  })

  return (
    <div className="teacher-exam-import__editor">
      <div className="teacher-exam-import__editor-meta">
        <span className={`is-${(question.type ?? 'MULTIPLE_CHOICE').toLowerCase()}`}>{isMultipleChoice ? 'Trắc nghiệm' : 'Tự luận'}</span>
        {!isMultipleChoice && <em>Backend hiện chưa hỗ trợ chỉnh sửa hoặc xuất bản câu tự luận</em>}
      </div>

      <label>
        Nội dung câu hỏi
        <Input.TextArea disabled={!isMultipleChoice} value={content} autoSize={{ minRows: 3, maxRows: 7 }} onChange={(event) => setContent(event.target.value)} />
      </label>

      <label className="teacher-exam-import__score">
        Điểm
        <InputNumber disabled={!isMultipleChoice} min={0.25} max={999.99} step={0.25} value={score} onChange={(value) => setScore(value ?? 0)} />
      </label>

      {isMultipleChoice ? (
        <div className="teacher-exam-import__options">
          <strong>Lựa chọn và đáp án đúng</strong>
          {options.map((option, index) => (
            <label key={option.optionId} className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
              <Radio checked={option.isCorrect} onChange={() => setCorrect(option.optionId)} />
              <span>{String.fromCharCode(65 + index)}</span>
              <Input value={option.content} onChange={(event) => updateOption(option.optionId, event.target.value)} />
              {option.isCorrect && <CheckOutlined />}
            </label>
          ))}
        </div>
      ) : (
        <label>
          Lời giải từ tài liệu
          <Input.TextArea disabled value={explanation} autoSize={{ minRows: 3, maxRows: 6 }} />
        </label>
      )}

      {isMultipleChoice && <label>
        Lời giải
        <Input.TextArea value={explanation} autoSize={{ minRows: 2, maxRows: 6 }} placeholder="Nhập lời giải hoặc giải thích đáp án..." onChange={(event) => setExplanation(event.target.value)} />
      </label>}

      {!valid && (
        <Alert
          type="warning"
          showIcon
          title={isMultipleChoice ? 'Điền đủ nội dung và chọn đúng một đáp án.' : 'Câu tự luận chưa được Backend hỗ trợ; không thể xác nhận và xuất bản đề này.'}
        />
      )}
      {errorMessage && <Alert type="error" showIcon title={errorMessage} />}
      <Button type="primary" icon={<SaveOutlined />} loading={isSaving} disabled={!isMultipleChoice || !dirty || !valid} onClick={() => void save()}>
        Lưu thay đổi
      </Button>
    </div>
  )
}
