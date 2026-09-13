import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'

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
  return (
    <section className={`teacher-exam-import__preview${collapsed ? ' is-collapsed' : ''}`} aria-label="Xem trước đề">
      <header>
        {!collapsed && (
          <div className="teacher-exam-import__preview-heading">
            <strong>Góc nhìn học sinh</strong>
          </div>
        )}
        <div className="teacher-exam-import__preview-actions">
          <Button
            type="text"
            icon={collapsed ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            aria-label={collapsed ? 'Hiện vùng xem trước' : 'Ẩn vùng xem trước'}
            title={collapsed ? 'Hiện vùng xem trước' : 'Ẩn vùng xem trước'}
            onClick={onToggleCollapsed}
          />
        </div>
      </header>

      {!collapsed && (
        <div className="teacher-exam-import__student-preview-body">
          {question ? (
            <AssignmentQuestionPlayer
              mode="readonly"
              questionType={question.type}
              selectionMode={question.selectionMode}
              questionNumber={getAssignmentQuestionNumber(question)}
              questionLabel={getAssignmentQuestionLabel(question)}
              score={question.score}
              content={question.content}
              imageKey={question.imageKey}
              imageUrl={question.imageUrl}
              options={question.options.map((option, index) => ({
                optionId: option.optionId || ('clientKey' in option ? String(option.clientKey) : `option-${index}`),
                label: option.label ?? String.fromCharCode(65 + index),
                content: option.content,
              }))}
              flagged={false}
              isFirst={isFirst}
              isLast={isLast}
              onPrevious={onPrevious}
              onNext={onNext}
            />
          ) : <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>}
        </div>
      )}
    </section>
  )
}
