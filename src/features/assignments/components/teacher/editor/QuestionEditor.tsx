import { CheckOutlined, DeleteOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, Input, InputNumber, Radio } from 'antd'
import { lazy, Suspense, useEffect, useState } from 'react'
import type {
  AssignmentQuestionDraft,
  AssignmentQuestionDraftOption,
  AssignmentQuestionSelectionMode,
  AssignmentQuestionType,
} from '../../../types/assignmentQuestion.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { RubricEditor } from '@/features/grading/components/rubric/RubricEditor'

const AssignmentRichTextEditor = lazy(() => import('./AssignmentRichTextEditor').then((module) => ({ default: module.AssignmentRichTextEditor })))

interface QuestionEditorProps {
  assignmentId?: string
  richEditing?: boolean
  question: AssignmentQuestionDraft
  dirty?: boolean
  isSaving?: boolean
  errorMessage: string | null
  onChange: (question: AssignmentQuestionDraft) => void
  onScoreChange?: (score: number) => void
  scoreMin?: number
  scoreMax?: number
  scoreDisabled?: boolean
  sessionInfo?: {
    className?: string
    gradeLevel?: string
    subject?: string
    chapterTitle?: string
    lessonTitle?: string
    learningObjectives?: string
  } | null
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

export function QuestionEditor({
  assignmentId = '',
  question,
  dirty = false,
  isSaving = false,
  errorMessage,
  onChange,
  onScoreChange,
  scoreMin = 0.1,
  scoreMax = 10,
  scoreDisabled = false,
  richEditing = false,
  sessionInfo = null,
}: QuestionEditorProps) {
  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const [aiPrompt, setAiPrompt] = useState('')
  useEffect(() => { setAiPrompt('') }, [question.questionId])
  const change = (patch: Partial<AssignmentQuestionDraft>) => onChange({ ...question, ...patch })

  const changeType = (type: AssignmentQuestionType) => {
    if (type === question.type) return
    if (type === 'ESSAY') {
      change({
        type,
        preservedMcqOptions: question.options,
        preservedMcqExplanation: question.explanation ?? '',
        options: [],
        explanation: question.preservedEssayExplanation,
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
      preservedEssayExplanation: question.explanation ?? '',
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

  const optionInput = (option: AssignmentQuestionDraftOption, index: number) => richEditing
    ? (
      <Suspense fallback={<span>Đang tải trình soạn thảo…</span>}>
        <AssignmentRichTextEditor
          label={`Phương án ${option.label} câu ${question.orderIndex}`}
          value={option.content}
          onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))}
        />
      </Suspense>
    )
    : (
      <Input
        aria-label={`Phương án ${option.label || String.fromCharCode(65 + index)}`}
        value={option.content}
        onChange={(event) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content: event.target.value } : item))}
      />
    )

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
        {richEditing ? <EditorSaveIndicator dirty={dirty} saving={isSaving} /> : null}
      </header>

      {richEditing ? (
        <div>
          Nội dung câu hỏi
          <Suspense fallback={<span>Đang tải trình soạn thảo…</span>}>
            <AssignmentRichTextEditor label={`Nội dung câu ${question.orderIndex}`} value={question.content} onChange={(content) => change({ content })} />
          </Suspense>
        </div>
      ) : (
        <label>
          Nội dung câu hỏi
          <Input.TextArea
            value={question.content}
            autoSize={{ minRows: 3 }}
            placeholder="Nhập nội dung câu hỏi"
            onChange={(event) => change({ content: event.target.value })}
          />
        </label>
      )}
      {!richEditing && question.content.trim() ? (
        <div className="teacher-exam-import__editor-live" aria-label="Xem trước nội dung câu hỏi">
          <AssignmentRichContent content={question.content} />
        </div>
      ) : null}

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
              <div key={option.clientKey} className={`teacher-exam-import__option-block${option.isCorrect ? ' is-correct' : ''}`}>
                <div className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
                  {question.selectionMode === 'MULTIPLE'
                    ? <Checkbox aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />
                    : <Radio aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />}
                  <span>{option.label ?? String.fromCharCode(65 + index)}</span>
                  {optionInput(option, index)}
                  {option.isCorrect ? <CheckOutlined /> : <span />}
                  <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa phương án ${option.label || String.fromCharCode(65 + index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
                </div>
                {!richEditing && option.content.trim() ? (
                  <div className="teacher-exam-import__editor-live" aria-label={`Xem trước phương án ${option.label || String.fromCharCode(65 + index)}`}>
                    <AssignmentRichContent content={option.content} />
                  </div>
                ) : null}
              </div>
            ))}
            <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createOption(question.questionId, question.options.length)])}>
              Thêm phương án
            </Button>
          </div>
        </>
      ) : null}

      <label>
        {isMultipleChoice ? 'Lời giải' : 'Đáp án mẫu / gợi ý chấm'}
        <Input.TextArea
          aria-label={isMultipleChoice ? 'Lời giải' : 'Đáp án mẫu / gợi ý chấm'}
          value={question.explanation ?? ''}
          autoSize={{ minRows: 2 }}
          placeholder={isMultipleChoice
            ? 'Nhập lời giải hoặc giải thích đáp án...'
            : 'Không bắt buộc. Nhập đáp án hoặc cách giải mẫu...'}
          onChange={(event) => change(isMultipleChoice
            ? { explanation: event.target.value, preservedMcqExplanation: event.target.value }
            : { explanation: event.target.value, preservedEssayExplanation: event.target.value })}
        />
      </label>
      {question.explanation.trim() ? (
        <div className="teacher-exam-import__editor-live" aria-label={isMultipleChoice ? 'Xem trước lời giải' : 'Xem trước đáp án mẫu'}>
          <AssignmentRichContent content={question.explanation} />
        </div>
      ) : null}

      {!isMultipleChoice && (
        <RubricEditor
          key={question.questionId}
          assignmentId={assignmentId || question.assignmentId}
          questionId={question.questionId}
          questionContent={question.content}
          maxScore={question.score}
          sessionInfo={sessionInfo}
          initialRubric={question.rubric}
          onFinalAnswerChange={(finalAnswer) => {
            if (finalAnswer?.trim()) {
              change({
                explanation: finalAnswer,
                preservedEssayExplanation: finalAnswer,
              })
            }
          }}
          onRubricChange={(rubric) => {
            if (onScoreChange && rubric.totalScore > 0) {
              onScoreChange(rubric.totalScore)
            }
            change({
              rubric,
              explanation: (rubric.finalAnswer?.trim() && !question.explanation?.trim()) ? rubric.finalAnswer : question.explanation,
              preservedEssayExplanation: (rubric.finalAnswer?.trim() && !question.explanation?.trim()) ? rubric.finalAnswer : question.explanation,
            })
          }}
        />
      )}

      {!richEditing && (
        <section className="teacher-exam-import__ai-prompt" aria-label="Sửa câu hỏi bằng AI">
          <strong>Sửa bằng AI</strong>
          <p>Mô tả cách bạn muốn chỉnh câu này. AI sẽ cập nhật đề, phương án hoặc đáp án mẫu.</p>
          <div className="teacher-exam-import__ai-prompt-row">
            <Input.TextArea
              aria-label="Prompt sửa câu hỏi"
              value={aiPrompt}
              autoSize={{ minRows: 2 }}
              placeholder="Ví dụ: rút gọn đề, sửa công thức LaTeX, đổi thành câu tự luận…"
              onChange={(event) => setAiPrompt(event.target.value)}
            />
            <Button type="primary" icon={<SendOutlined />} aria-label="Gửi cho AI" disabled={!aiPrompt.trim()} />
          </div>
        </section>
      )}

      {errorMessage && <Alert type="error" showIcon title={errorMessage} />}
    </div>
  )
}
