import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useState } from 'react'
import { AssignmentQuestionPlayer } from '../../common/AssignmentQuestionPlayer'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'
import type { AssignmentReviewBlock, AssignmentReviewIssue } from '../../../types/assignmentReview.types'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'
import { SourceDocumentPreview } from './SourceDocumentPreview'

interface StudentQuestionPreviewProps {
  question?: AssignmentQuestion
  collapsed: boolean
  previewUrl?: string | null
  blocks?: AssignmentReviewBlock[]
  issues?: AssignmentReviewIssue[]
  isFirst?: boolean
  isLast?: boolean
  onToggleCollapsed: () => void
  onPrevious?: () => void
  onNext?: () => void
  onRefreshPreview?: () => Promise<unknown>
}

export function StudentQuestionPreview({
  question,
  collapsed,
  previewUrl = null,
  blocks = [],
  issues = [],
  isFirst = true,
  isLast = true,
  onToggleCollapsed,
  onPrevious = () => undefined,
  onNext = () => undefined,
  onRefreshPreview,
}: StudentQuestionPreviewProps) {
  const [activeTab, setActiveTab] = useState<'student' | 'source'>('student')
  return (
    <section className={`teacher-exam-import__preview${collapsed ? ' is-collapsed' : ''}`} aria-label="Xem trước đề">
      <header>
        {!collapsed && (
          <div className="teacher-exam-import__preview-heading">
            <div className="teacher-exam-import__preview-tabs" role="tablist" aria-label="Chế độ xem trước">
              <button type="button" role="tab" aria-selected={activeTab === 'student'} className={activeTab === 'student' ? 'is-active' : ''} onClick={() => setActiveTab('student')}>Góc nhìn học sinh</button>
              <button type="button" role="tab" aria-selected={activeTab === 'source'} className={activeTab === 'source' ? 'is-active' : ''} onClick={() => setActiveTab('source')}>Tài liệu gốc</button>
            </div>
            {question && <span>Câu {question.orderIndex} · {question.score} điểm</span>}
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

      {!collapsed && activeTab === 'student' && (
        <div className="teacher-exam-import__student-preview-body" role="tabpanel">
          {question ? (
            <AssignmentQuestionPlayer
              mode="readonly"
              questionType={question.type}
              selectionMode={question.selectionMode}
              questionNumber={getAssignmentQuestionNumber(question)}
              questionLabel={getAssignmentQuestionLabel(question)}
              content={question.content}
              imageKey={question.imageKey}
              imageUrl={question.imageUrl}
              options={question.options.map((option, index) => ({
                optionId: option.optionId,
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

      {!collapsed && activeTab === 'source' && <div className="teacher-exam-import__source-preview-body" role="tabpanel">
        <SourceDocumentPreview previewUrl={previewUrl} question={question} blocks={blocks} issues={issues} onRefreshPreview={onRefreshPreview} />
      </div>}
    </section>
  )
}
