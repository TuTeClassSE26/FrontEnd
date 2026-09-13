import { BookOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import { AssignmentRichContent } from './AssignmentRichContent'
import './assignment-question-player.css'

export interface AssignmentQuestionPlayerOption {
  optionId: string
  label: string
  content: string
  isCorrect?: boolean
}

interface AssignmentQuestionPlayerProps {
  mode?: 'interactive' | 'readonly' | 'answerKey'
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
  showNavigation?: boolean
  headerExtra?: ReactNode
  unsupportedMessage?: string
  onSelectOption?: (optionId: string) => void
  onToggleCorrect?: (optionId: string) => void
  onAnswerTextChange?: (answerText: string) => void
  onToggleFlag?: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AssignmentQuestionPlayer(props: AssignmentQuestionPlayerProps) {
  const mode = props.mode ?? 'interactive'
  const readOnly = mode === 'readonly'
  const answerKey = mode === 'answerKey'
  const showNavigation = props.showNavigation !== false
  return (
    <div className="assignment-question-player">
      <article className="assignment-question-player__card">
        <div className="assignment-question-player__meta">
          <strong>{props.questionLabel ?? `Câu ${props.questionNumber}`}</strong>
          {(props.headerExtra || typeof props.score === 'number' || mode === 'interactive') && (
            <div className="assignment-question-player__meta-end">
              {props.headerExtra}
              {typeof props.score === 'number' && <span className="assignment-question-player__score">{props.score} điểm</span>}
              {mode === 'interactive' && <button
                type="button"
                className={props.flagged ? 'is-flagged' : ''}
                aria-pressed={props.flagged}
                onClick={props.onToggleFlag}
              >
                <BookOutlined /> {props.flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
              </button>}
            </div>
          )}
        </div>

        <AssignmentRichContent
          className="assignment-question-player__content"
          content={props.content}
          imageKey={props.imageKey}
          imageUrl={props.imageUrl}
        />

        {props.questionType === 'ESSAY' ? (
          (mode === 'interactive' || (readOnly && (props.answerText ?? '').trim())) ? (
            <textarea
              className="assignment-question-player__essay-answer"
              aria-label="Câu trả lời tự luận"
              placeholder="Nhập câu trả lời của bạn..."
              value={props.answerText ?? ''}
              disabled={readOnly}
              onChange={(event) => props.onAnswerTextChange?.(event.target.value)}
            />
          ) : null
        ) : props.unsupportedMessage ? (
          <div className="assignment-question-player__unsupported" role="note">
            {props.unsupportedMessage}
          </div>
        ) : (
          <div className="assignment-question-player__answers">
            {props.options.map((option) => {
              const selected = props.selectedOptionId === option.optionId
              const markedCorrect = (readOnly || answerKey) && option.isCorrect
              const content = <>
                <span className={props.selectionMode === 'MULTIPLE' ? 'is-checkbox' : ''}>{option.label}</span>
                <AssignmentRichContent className="assignment-question-player__answer-content" content={option.content} />
                {(selected || markedCorrect) && <i aria-hidden="true">✓</i>}
              </>
              const className = [
                'assignment-question-player__answer',
                readOnly ? 'is-readonly' : '',
                selected ? 'is-selected' : '',
                markedCorrect ? 'is-correct' : '',
              ].filter(Boolean).join(' ')
              if (readOnly) {
                return (
                  <div key={option.optionId} className={className}>
                    {content}
                  </div>
                )
              }
              return (
                <button
                  type="button"
                  key={option.optionId}
                  className={className}
                  aria-label={answerKey ? `Đáp án đúng ${option.label}` : undefined}
                  aria-pressed={answerKey ? Boolean(option.isCorrect) : selected}
                  onClick={() => answerKey
                    ? props.onToggleCorrect?.(option.optionId)
                    : props.onSelectOption?.(option.optionId)}
                >
                  {content}
                </button>
              )
            })}
          </div>
        )}
      </article>

      {showNavigation && (
        <footer className="assignment-question-player__navigation">
          <button type="button" disabled={props.isFirst} onClick={props.onPrevious}>
            <LeftOutlined /> Câu trước
          </button>
          <button type="button" disabled={props.isLast} onClick={props.onNext}>
            Câu tiếp theo <RightOutlined />
          </button>
        </footer>
      )}
    </div>
  )
}
