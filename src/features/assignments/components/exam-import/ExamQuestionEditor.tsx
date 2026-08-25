import { Alert, Button, Input, InputNumber, Radio } from 'antd'
import { CheckOutlined, SaveOutlined } from '@ant-design/icons'
import { useEffect, useMemo, useState } from 'react'
import type { ExamQuestionOption, ReviewQuestion, UpdateExamQuestionInput } from '../../types/examImport.types'

interface ExamQuestionEditorProps {
  question: ReviewQuestion
  isSaving: boolean
  errorMessage: string | null
  onDirtyChange: (dirty: boolean) => void
  onSave: (input: UpdateExamQuestionInput) => Promise<void>
}

export function ExamQuestionEditor({ question, isSaving, errorMessage, onDirtyChange, onSave }: ExamQuestionEditorProps) {
  const [content, setContent] = useState(question.content)
  const [score, setScore] = useState(question.score)
  const [options, setOptions] = useState<ExamQuestionOption[]>(question.options)
  const [answerGuide, setAnswerGuide] = useState(question.answerGuide ?? '')

  useEffect(() => {
    setContent(question.content)
    setScore(question.score)
    setOptions(question.options)
    setAnswerGuide(question.answerGuide ?? '')
  }, [question])

  const dirty = useMemo(() => content !== question.content || score !== question.score || JSON.stringify(options) !== JSON.stringify(question.options) || answerGuide !== (question.answerGuide ?? ''), [answerGuide, content, options, question, score])
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const valid = content.trim().length > 0 && score > 0 && (!isMultipleChoice || (options.length >= 2 && options.every((item) => item.content.trim()) && options.filter((item) => item.isCorrect).length === 1))
  const setCorrect = (optionId: string) => setOptions((current) => current.map((item) => ({ ...item, isCorrect: item.optionId === optionId })))
  const updateOption = (optionId: string, value: string) => setOptions((current) => current.map((item) => item.optionId === optionId ? { ...item, content: value } : item))

  return (
    <div className="teacher-exam-import__editor">
      <div className="teacher-exam-import__editor-meta">
        <span className={`is-${question.type.toLowerCase()}`}>{isMultipleChoice ? 'Trắc nghiệm' : 'Tự luận'}</span>
        {question.confidence != null && <em>Độ tin cậy {question.confidence}%</em>}
      </div>
      <label>Nội dung câu hỏi<Input.TextArea value={content} autoSize={{ minRows: 3, maxRows: 7 }} onChange={(event) => setContent(event.target.value)} /></label>
      <label className="teacher-exam-import__score">Điểm<InputNumber min={0.25} max={100} step={0.25} value={score} onChange={(value) => setScore(value ?? 0)} /></label>
      {isMultipleChoice ? (
        <div className="teacher-exam-import__options">
          <strong>Lựa chọn và đáp án đúng</strong>
          {options.map((option, index) => (
            <label key={option.optionId} className={option.isCorrect ? 'is-correct' : ''}>
              <Radio checked={option.isCorrect} onChange={() => setCorrect(option.optionId)} />
              <span>{String.fromCharCode(65 + index)}</span>
              <Input value={option.content} onChange={(event) => updateOption(option.optionId, event.target.value)} />
              {option.isCorrect && <CheckOutlined />}
            </label>
          ))}
        </div>
      ) : <label>Hướng dẫn đáp án<Input.TextArea value={answerGuide} autoSize={{ minRows: 3, maxRows: 6 }} placeholder="Nhập đáp án hoặc hướng dẫn chấm..." onChange={(event) => setAnswerGuide(event.target.value)} /></label>}
      {!valid && <Alert type="warning" showIcon message={isMultipleChoice ? 'Điền đủ nội dung và chọn đúng một đáp án.' : 'Nội dung và số điểm phải hợp lệ.'} />}
      {errorMessage && <Alert type="error" showIcon message={errorMessage} />}
      <Button type="primary" icon={<SaveOutlined />} loading={isSaving} disabled={!dirty || !valid} onClick={() => void onSave({ type: question.type, content: content.trim(), score, options: isMultipleChoice ? options.map((item) => ({ ...item, content: item.content.trim() })) : [], answerGuide: isMultipleChoice ? null : answerGuide.trim() || null })}>Lưu thay đổi</Button>
    </div>
  )
}

