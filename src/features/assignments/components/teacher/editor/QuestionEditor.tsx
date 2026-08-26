import { CheckOutlined, SaveOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, Input, InputNumber, Radio } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import type {
  AssignmentQuestion,
  AssignmentQuestionOption,
  AssignmentQuestionSelectionMode,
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
  const [score, setScore] = useState(question.score)
  const [options, setOptions] = useState<AssignmentQuestionOption[]>(question.options)
  const [answerGuide, setAnswerGuide] = useState(question.answerGuide ?? '')
  const [selectionMode, setSelectionMode] = useState<AssignmentQuestionSelectionMode>(question.selectionMode ?? 'SINGLE')

  useEffect(() => {
    setContent(question.content)
    setScore(question.score)
    setOptions(question.options)
    setAnswerGuide(question.answerGuide ?? '')
    setSelectionMode(question.selectionMode ?? 'SINGLE')
  }, [question])

  const dirty = useMemo(() => (
    content !== question.content
    || score !== question.score
    || JSON.stringify(options) !== JSON.stringify(question.options)
    || answerGuide !== (question.answerGuide ?? '')
    || (question.type === 'MULTIPLE_CHOICE' && selectionMode !== (question.selectionMode ?? 'SINGLE'))
  ), [answerGuide, content, options, question, score, selectionMode])

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const correctCount = options.filter((item) => item.isCorrect).length
  const validCorrectCount = selectionMode === 'MULTIPLE' ? correctCount >= 2 : correctCount === 1
  const valid = content.trim().length > 0
    && score > 0
    && (!isMultipleChoice || (options.length >= 2 && options.every((item) => item.content.trim()) && validCorrectCount))

  const setCorrect = (optionId: string) => {
    setOptions((current) => current.map((item) => ({ ...item, isCorrect: item.optionId === optionId })))
  }

  const toggleCorrect = (optionId: string) => {
    setOptions((current) => current.map((item) => (
      item.optionId === optionId ? { ...item, isCorrect: !item.isCorrect } : item
    )))
  }

  const changeSelectionMode = (value: string | number) => {
    const nextMode = value as AssignmentQuestionSelectionMode
    if (nextMode === selectionMode) return
    if (nextMode === 'SINGLE') {
      setOptions((current) => current.map((item) => ({ ...item, isCorrect: false })))
    }
    setSelectionMode(nextMode)
  }

  const updateOption = (optionId: string, value: string) => {
    setOptions((current) => current.map((item) => (
      item.optionId === optionId ? { ...item, content: value } : item
    )))
  }

  const save = () => onSave({
    type: question.type,
    selectionMode: isMultipleChoice ? selectionMode : null,
    content: content.trim(),
    score,
    options: isMultipleChoice ? options.map((item) => ({ ...item, content: item.content.trim() })) : [],
    answerGuide: isMultipleChoice ? null : answerGuide.trim() || null,
  })

  return (
    <div className="teacher-exam-import__editor">
      <div className="teacher-exam-import__editor-meta">
        <span className={`is-${question.type.toLowerCase()}`}>{isMultipleChoice ? 'Trắc nghiệm' : 'Tự luận'}</span>
        {question.confidence != null && <em>Độ tin cậy {question.confidence}%</em>}
      </div>

      <label>
        Nội dung câu hỏi
        <Input.TextArea value={content} autoSize={{ minRows: 3, maxRows: 7 }} onChange={(event) => setContent(event.target.value)} />
      </label>

      <label className="teacher-exam-import__score">
        Điểm
        <InputNumber min={0.25} max={100} step={0.25} value={score} onChange={(value) => setScore(value ?? 0)} />
      </label>

      {isMultipleChoice ? (
        <div className="teacher-exam-import__options">
          <div className="teacher-exam-import__answer-mode">
            <strong>Kiểu đáp án</strong>
            <Radio.Group
              aria-label="Kiểu đáp án trắc nghiệm"
              value={selectionMode}
              onChange={(event) => changeSelectionMode(event.target.value)}
            >
              <Radio value="SINGLE">Một đáp án</Radio>
              <Radio value="MULTIPLE">Nhiều đáp án</Radio>
            </Radio.Group>
          </div>
          <strong>Lựa chọn và đáp án đúng</strong>
          {options.map((option, index) => (
            <label key={option.optionId} className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
              {selectionMode === 'SINGLE'
                ? <Radio checked={option.isCorrect} onChange={() => setCorrect(option.optionId)} />
                : <Checkbox checked={option.isCorrect} onChange={() => toggleCorrect(option.optionId)} />}
              <span>{String.fromCharCode(65 + index)}</span>
              <Input value={option.content} onChange={(event) => updateOption(option.optionId, event.target.value)} />
              {option.isCorrect && <CheckOutlined />}
            </label>
          ))}
        </div>
      ) : (
        <label>
          Hướng dẫn đáp án
          <Input.TextArea value={answerGuide} autoSize={{ minRows: 3, maxRows: 6 }} placeholder="Nhập đáp án hoặc hướng dẫn chấm..." onChange={(event) => setAnswerGuide(event.target.value)} />
        </label>
      )}

      {!valid && (
        <Alert
          type="warning"
          showIcon
          title={isMultipleChoice
            ? selectionMode === 'MULTIPLE'
              ? 'Điền đủ nội dung và chọn ít nhất hai đáp án đúng.'
              : 'Điền đủ nội dung và chọn đúng một đáp án.'
            : 'Nội dung và số điểm phải hợp lệ.'}
        />
      )}
      {errorMessage && <Alert type="error" showIcon title={errorMessage} />}
      <Button type="primary" icon={<SaveOutlined />} loading={isSaving} disabled={!dirty || !valid} onClick={() => void save()}>
        Lưu thay đổi
      </Button>
    </div>
  )
}
