import { BookOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import { AssignmentRichContent } from './AssignmentRichContent'
import './assignment-question-player.css'

export interface AssignmentQuestionPlayerOption {
  optionId: string
  label: string
  content: string
}

interface AssignmentQuestionPlayerProps {
  mode?: 'interactive' | 'readonly'
  questionType?: 'MULTIPLE_CHOICE' | 'ESSAY'
  selectionMode?: 'SINGLE' | 'MULTIPLE'
  questionNumber: number
  questionLabel?: string
  score?: number
  content: string
  imageKey?: string | null
  imageUrl?: string | null
  options: AssignmentQuestionPlayerOption[]
  selectedOptionId?: string
  answerText?: string
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  unsupportedMessage?: string
  onSelectOption?: (optionId: string) => void
  onAnswerTextChange?: (answerText: string) => void
  onToggleFlag?: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AssignmentQuestionPlayer(props: AssignmentQuestionPlayerProps) {
  const readOnly = props.mode === 'readonly'
  return (
    <div className="assignment-question-player">
      <article className="assignment-question-player__card">
        <div className="assignment-question-player__meta">
          <strong>{props.questionLabel ?? `Câu ${props.questionNumber}`}</strong>
          {typeof props.score === 'number' && <span className="assignment-question-player__score">{props.score} điểm</span>}
          {!readOnly && <button
            type="button"
            className={props.flagged ? 'is-flagged' : ''}
            aria-pressed={props.flagged}
            onClick={props.onToggleFlag}
          >
            <BookOutlined /> {props.flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>}
        </div>

        <AssignmentRichContent
          className="assignment-question-player__content"
          content={props.content}
          imageKey={props.imageKey}
          imageUrl={props.imageUrl}
        />

        {props.questionType === 'ESSAY' ? (
          <textarea
            className="assignment-question-player__essay-answer"
            aria-label="Câu trả lời tự luận"
            placeholder="Nhập câu trả lời của bạn..."
            value={props.answerText ?? ''}
            disabled={readOnly}
            onChange={(event) => props.onAnswerTextChange?.(event.target.value)}
          />
        ) : props.unsupportedMessage ? (
          <div className="assignment-question-player__unsupported" role="note">
            {props.unsupportedMessage}
          </div>
        ) : (
          <div className="assignment-question-player__answers">
            {props.options.map((option) => {
              const selected = props.selectedOptionId === option.optionId
              const content = <>
                <span className={props.selectionMode === 'MULTIPLE' ? 'is-checkbox' : ''}>{option.label}</span>
                <AssignmentRichContent className="assignment-question-player__answer-content" content={option.content} />
                {selected && <i aria-hidden="true">✓</i>}
              </>
              return readOnly ? (
                <div key={option.optionId} className="assignment-question-player__answer is-readonly">
                  {content}
                </div>
              ) : (
                <button
                  type="button"
                  key={option.optionId}
                  className={`assignment-question-player__answer${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => props.onSelectOption?.(option.optionId)}
                >
                  {content}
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
