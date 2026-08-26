import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button, Checkbox, Input, Radio } from 'antd'
import { useState } from 'react'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'

type StudentPreviewAnswer = string | string[]

interface StudentQuestionPreviewProps {
  question?: AssignmentQuestion
  collapsed: boolean
  onToggleCollapsed: () => void
}

export function StudentQuestionPreview({ question, collapsed, onToggleCollapsed }: StudentQuestionPreviewProps) {
  const [answers, setAnswers] = useState<Record<string, StudentPreviewAnswer>>({})
  const answer = question ? answers[question.questionId] : undefined

  const setAnswer = (value: StudentPreviewAnswer) => {
    if (!question) return
    setAnswers((current) => ({ ...current, [question.questionId]: value }))
  }

  const toggleMultipleAnswer = (optionId: string) => {
    const selected = Array.isArray(answer) ? answer : []
    setAnswer(selected.includes(optionId)
      ? selected.filter((item) => item !== optionId)
      : [...selected, optionId])
  }

  const isMultipleChoice = question?.type === 'MULTIPLE_CHOICE'
  const selectionMode = question?.selectionMode ?? 'SINGLE'

  return (
    <section className={`teacher-exam-import__preview${collapsed ? ' is-collapsed' : ''}`} aria-label="Góc nhìn học sinh">
      <header>
        {!collapsed && (
          <div className="teacher-exam-import__preview-meta">
            <strong>Góc nhìn học sinh</strong>
            {question && <span>Câu {question.orderIndex} · {question.score} điểm</span>}
          </div>
        )}
        <div className="teacher-exam-import__preview-actions">
          <Button
            type="text"
            icon={collapsed ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            aria-label={collapsed ? 'Hiện góc nhìn học sinh' : 'Ẩn góc nhìn học sinh'}
            title={collapsed ? 'Hiện góc nhìn học sinh' : 'Ẩn góc nhìn học sinh'}
            onClick={onToggleCollapsed}
          />
        </div>
      </header>

      {!collapsed && (
        <div className="teacher-exam-import__student-preview-body">
          {question ? (
            <article className="teacher-exam-import__student-question">
              <div className="teacher-exam-import__student-question-heading">
                <span>Câu {question.orderIndex}</span>
                <em>{question.score} điểm</em>
              </div>
              <h2>{question.content}</h2>

              {isMultipleChoice ? (
                <div className="teacher-exam-import__student-options">
                  {question.options.map((option, index) => (
                    <label key={option.optionId} className="teacher-exam-import__student-option">
                      {selectionMode === 'MULTIPLE' ? (
                        <Checkbox
                          checked={Array.isArray(answer) && answer.includes(option.optionId)}
                          onChange={() => toggleMultipleAnswer(option.optionId)}
                        />
                      ) : (
                        <Radio
                          checked={answer === option.optionId}
                          onChange={() => setAnswer(option.optionId)}
                        />
                      )}
                      <span>{String.fromCharCode(65 + index)}</span>
                      <p>{option.content}</p>
                    </label>
                  ))}
                </div>
              ) : (
                <label className="teacher-exam-import__student-essay">
                  Câu trả lời của em
                  <Input.TextArea
                    value={typeof answer === 'string' ? answer : ''}
                    autoSize={{ minRows: 6, maxRows: 12 }}
                    placeholder="Nhập câu trả lời..."
                    onChange={(event) => setAnswer(event.target.value)}
                  />
                </label>
              )}
            </article>
          ) : <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>}
        </div>
      )}
    </section>
  )
}
