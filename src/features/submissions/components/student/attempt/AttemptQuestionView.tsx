import { BookOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import { AnswerField } from './AnswerField'

interface Props {
  question: AssignmentQuestion
  selectedOptionId?: string
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  onAnswer: (optionId: string) => void
  onFlag: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AttemptQuestionView({
  question,
  selectedOptionId,
  flagged,
  isFirst,
  isLast,
  onAnswer,
  onFlag,
  onPrevious,
  onNext,
}: Props) {
  return (
    <div className="attempt-question-wrap">
      <article className="attempt-question">
        <div className="attempt-question__meta">
          <strong>Câu {question.order}</strong>
          <button type="button" className={flagged ? 'is-flagged' : ''} onClick={onFlag}>
            <BookOutlined /> {flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>
        </div>

        <h2>{question.content}</h2>

        <div className="attempt-answer-list">
          {question.options.map((option) => (
            <AnswerField
              key={option.optionId}
              option={option}
              selected={selectedOptionId === option.optionId}
              onSelect={() => onAnswer(option.optionId)}
            />
          ))}
        </div>
      </article>

      <footer className="attempt-question-nav">
        <button type="button" disabled={isFirst} onClick={onPrevious}>
          <LeftOutlined /> Câu trước
        </button>
        <span>Câu {question.order}</span>
        <button type="button" disabled={isLast} onClick={onNext}>
          Câu tiếp theo <RightOutlined />
        </button>
      </footer>
    </div>
  )
}
