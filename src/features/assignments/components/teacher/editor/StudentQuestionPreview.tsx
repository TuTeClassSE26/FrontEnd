import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useState } from 'react'
import { AssignmentQuestionPlayer } from '../../common/AssignmentQuestionPlayer'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'

interface StudentQuestionPreviewProps {
  question?: AssignmentQuestion
  collapsed: boolean
  isFirst?: boolean
  isLast?: boolean
  onToggleCollapsed: () => void
  onPrevious?: () => void
  onNext?: () => void
}

export function StudentQuestionPreview({
  question,
  collapsed,
  isFirst = true,
  isLast = true,
  onToggleCollapsed,
  onPrevious = () => undefined,
  onNext = () => undefined,
}: StudentQuestionPreviewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [flaggedQuestionIds, setFlaggedQuestionIds] = useState<Set<string>>(() => new Set())
  const answer = question ? answers[question.questionId] : undefined

  const toggleAnswer = (optionId: string) => {
    if (!question) return
    setAnswers((current) => {
      if (current[question.questionId] !== optionId) return { ...current, [question.questionId]: optionId }
      const next = { ...current }
      delete next[question.questionId]
      return next
    })
  }

  const toggleFlag = () => {
    if (!question) return
    setFlaggedQuestionIds((current) => {
      const next = new Set(current)
      if (next.has(question.questionId)) next.delete(question.questionId)
      else next.add(question.questionId)
      return next
    })
  }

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
            <AssignmentQuestionPlayer
              questionNumber={question.orderIndex ?? question.order ?? 1}
              content={question.content}
              options={question.options.map((option, index) => ({
                optionId: option.optionId,
                label: option.label ?? String.fromCharCode(65 + index),
                content: option.content,
              }))}
              selectedOptionId={answer}
              flagged={flaggedQuestionIds.has(question.questionId)}
              isFirst={isFirst}
              isLast={isLast}
              unsupportedMessage={question.type === 'ESSAY' ? 'Câu tự luận chưa được hỗ trợ trong giao diện làm bài hiện tại.' : undefined}
              onSelectOption={toggleAnswer}
              onToggleFlag={toggleFlag}
              onPrevious={onPrevious}
              onNext={onNext}
            />
          ) : <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>}
        </div>
      )}
    </section>
  )
}
