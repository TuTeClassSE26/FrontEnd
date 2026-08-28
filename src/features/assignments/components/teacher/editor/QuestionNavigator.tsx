import { DownOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useEffect, useId, useRef, useState } from 'react'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'
import { getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'

interface QuestionNavigatorProps {
  questions: AssignmentQuestion[]
  selectedId: string
  onSelect: (question: AssignmentQuestion) => void
}

export function QuestionNavigator({ questions, selectedId, onSelect }: QuestionNavigatorProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const navigatorBodyId = useId()
  const [expanded, setExpanded] = useState(false)
  const selectedIndex = questions.findIndex((item) => item.questionId === selectedId)

  useEffect(() => {
    const selectedQuestion = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    selectedQuestion?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [selectedId])

  useEffect(() => {
    if (!expanded) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [expanded])

  const adjacent = (offset: number) => {
    const next = questions[selectedIndex + offset]
    if (next) onSelect(next)
  }

  const questionButton = (question: AssignmentQuestion, grid = false) => {
    const typeLabel = question.type === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận'
    const questionNumber = getAssignmentQuestionNumber(question)
    const accessibleLabel = `Câu ${questionNumber}, ${typeLabel}, ${question.score} điểm`
    return <button
      key={`${grid ? 'grid' : 'strip'}-${question.questionId}`}
      type="button"
      role="tab"
      aria-label={accessibleLabel}
      title={accessibleLabel}
      aria-selected={question.questionId === selectedId}
      className={question.questionId === selectedId ? 'is-active' : ''}
      onClick={() => onSelect(question)}
    >{questionNumber}</button>
  }

  return <aside
    className={`teacher-exam-import__question-strip${expanded ? ' is-expanded' : ''}`}
    aria-label="Danh sách câu hỏi"
    onKeyDown={(event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      adjacent(event.key === 'ArrowLeft' ? -1 : 1)
    }}
  >
    <header>
      <h2>Câu hỏi</h2>
      <div className="teacher-exam-import__question-summary">
        <span>Câu {Math.max(0, selectedIndex + 1)}/{questions.length}</span>
        <Button
          className={`teacher-exam-import__question-expand${expanded ? ' is-expanded' : ''}`}
          size="small"
          aria-label={expanded ? 'Thu gọn danh sách câu hỏi' : 'Mở lưới câu hỏi'}
          aria-expanded={expanded}
          aria-controls={navigatorBodyId}
          icon={<DownOutlined />}
          onClick={() => setExpanded((current) => !current)}
        />
      </div>
    </header>

    {expanded
      ? <div id={navigatorBodyId} className="teacher-exam-import__question-grid" role="tablist" aria-label="Lưới câu hỏi">
          {questions.map((question) => questionButton(question, true))}
        </div>
      : <div id={navigatorBodyId} className="teacher-exam-import__question-carousel">
          <Button className="teacher-exam-import__question-adjacent" size="small" aria-label="Câu trước" icon={<LeftOutlined />} disabled={selectedIndex <= 0} onClick={() => adjacent(-1)} />
          <div
            className="teacher-exam-import__question-list"
            ref={listRef}
            role="tablist"
            aria-label="Chọn câu hỏi"
            onWheel={(event) => {
              if (!event.shiftKey || !event.deltaY) return
              event.currentTarget.scrollLeft += event.deltaY
              event.preventDefault()
            }}
          >{questions.map((question) => questionButton(question))}</div>
          <Button className="teacher-exam-import__question-adjacent" size="small" aria-label="Câu tiếp theo" icon={<RightOutlined />} disabled={selectedIndex < 0 || selectedIndex >= questions.length - 1} onClick={() => adjacent(1)} />
        </div>}
  </aside>
}
