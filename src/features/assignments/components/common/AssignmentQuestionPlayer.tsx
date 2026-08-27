import { BookOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import './assignment-question-player.css'

export interface AssignmentQuestionPlayerOption {
  optionId: string
  label: string
  content: string
}

interface AssignmentQuestionPlayerProps {
  questionNumber: number
  content: string
  options: AssignmentQuestionPlayerOption[]
  selectedOptionId?: string
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  unsupportedMessage?: string
  onSelectOption: (optionId: string) => void
  onToggleFlag: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AssignmentQuestionPlayer(props: AssignmentQuestionPlayerProps) {
  return (
    <div className="assignment-question-player">
      <article className="assignment-question-player__card">
        <div className="assignment-question-player__meta">
          <strong>Câu {props.questionNumber}</strong>
          <button
            type="button"
            className={props.flagged ? 'is-flagged' : ''}
            aria-pressed={props.flagged}
            onClick={props.onToggleFlag}
          >
            <BookOutlined /> {props.flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>
        </div>

        <h2>{props.content}</h2>

        {props.unsupportedMessage ? (
          <div className="assignment-question-player__unsupported" role="note">
            {props.unsupportedMessage}
          </div>
        ) : (
          <div className="assignment-question-player__answers">
            {props.options.map((option) => {
              const selected = props.selectedOptionId === option.optionId
              return (
                <button
                  type="button"
                  key={option.optionId}
                  className={`assignment-question-player__answer${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => props.onSelectOption(option.optionId)}
                >
                  <span>{option.label}</span>
                  <strong>{option.content}</strong>
                  {selected && <i aria-hidden="true">✓</i>}
                </button>
              )
            })}
          </div>
        )}
      </article>

      <footer className="assignment-question-player__navigation">
        <button type="button" disabled={props.isFirst} onClick={props.onPrevious}>
          <LeftOutlined /> Câu trước
        </button>
        <span>Câu {props.questionNumber}</span>
        <button type="button" disabled={props.isLast} onClick={props.onNext}>
          Câu tiếp theo <RightOutlined />
        </button>
      </footer>
    </div>
  )
}
