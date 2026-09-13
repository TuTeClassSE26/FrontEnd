import { DownOutlined } from '@ant-design/icons'
import { Popover, Tooltip } from 'antd'
import { useState } from 'react'
import type { AssignmentQuestionDraft } from '../../../types/assignmentQuestion.types'
import { getAssignmentQuestionCompleteness } from '../../../utils/assignmentValidation'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'

interface ReviewQuestionPickerProps {
  questions: AssignmentQuestionDraft[]
  activeId: string
  onSelect: (questionId: string) => void
}

export function ReviewQuestionStatus({ question }: { question: AssignmentQuestionDraft }) {
  const completeness = getAssignmentQuestionCompleteness(question)
  const status = (
    <em className={`teacher-exam-import__workspace-status${completeness.ready ? ' is-ready' : ' is-incomplete'}`}>
      {completeness.label}
    </em>
  )
  if (completeness.ready) return status
  return (
    <Tooltip
      title={(
        <ul className="teacher-exam-import__workspace-status-tip">
          {completeness.issues.map((issue) => <li key={issue}>{issue}</li>)}
        </ul>
      )}
    >
      <span>{status}</span>
    </Tooltip>
  )
}

export function ReviewQuestionPicker({ questions, activeId, onSelect }: ReviewQuestionPickerProps) {
  const [open, setOpen] = useState(false)
  const active = questions.find((question) => question.questionId === activeId)
  const activeReady = active ? getAssignmentQuestionCompleteness(active).ready : false
  const readyCount = questions.filter((question) => getAssignmentQuestionCompleteness(question).ready).length
  const total = questions.length
  const progress = total ? Math.round((readyCount / total) * 100) : 0

  const pick = (questionId: string) => {
    onSelect(questionId)
    setOpen(false)
  }

  return (
    <Popover
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottom"
      arrow={false}
      destroyOnHidden
      classNames={{ root: 'teacher-exam-import__question-picker-popover' }}
      content={(
        <div className="teacher-exam-import__question-picker" role="dialog" aria-label="Danh sách câu hỏi">
          <strong>Danh sách câu hỏi</strong>
          <div className="teacher-exam-import__question-picker-grid">
            {questions.map((question) => {
              const ready = getAssignmentQuestionCompleteness(question).ready
              const current = question.questionId === activeId
              const label = getAssignmentQuestionLabel(question)
              return (
                <button
                  type="button"
                  key={question.questionId}
                  title={label}
                  aria-current={current || undefined}
                  aria-label={current ? `${label}, đang xem` : `${label}, ${ready ? 'đã có đáp án' : 'chưa có đáp án'}`}
                  className={`teacher-exam-import__question-picker-item${ready ? ' is-ready' : ' is-incomplete'}${current ? ' is-current' : ''}`}
                  onClick={() => pick(question.questionId)}
                >
                  {getAssignmentQuestionNumber(question)}
                </button>
              )
            })}
          </div>
          <footer className="teacher-exam-import__question-picker-footer">
            <span>{readyCount}/{total} câu đã có đáp án</span>
            <div
              className="teacher-exam-import__question-picker-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={`${readyCount} trên ${total} câu đã có đáp án`}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </footer>
        </div>
      )}
    >
      <button
        type="button"
        className={`teacher-exam-import__question-select${activeReady ? ' is-ready' : ' is-incomplete'}${open ? ' is-open' : ''}`}
        aria-label="Chọn câu hỏi"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span>{active ? getAssignmentQuestionLabel(active) : 'Câu hỏi'}</span>
        <DownOutlined aria-hidden />
      </button>
    </Popover>
  )
}
