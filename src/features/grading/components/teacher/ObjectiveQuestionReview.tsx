import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { StemVisualFigure } from '@/shared/components/question-content/StemVisualFigure'
import { parseTrueFalseAnswer } from '@/shared/components/question-content/trueFalseAnswer'
import type {
  TeacherGradingAnswer,
  TeacherGradingQuestion,
} from '../../types/teacherGrading.types'
import { formatPoints } from '../../utils/teacherGradingDisplay'

interface ObjectiveQuestionReviewProps {
  question: TeacherGradingQuestion
  answer: TeacherGradingAnswer | undefined
  index: number
  /** Whether a student is selected: the answer key is shown inline only while reviewing one. */
  hasStudent: boolean
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
}

/** Read-only review of a true/false question: each statement with the student's pick and the key. */
export function TrueFalseQuestionReview({
  question,
  answer,
  index,
  figureUrls,
  figurePreviewUrls,
}: ObjectiveQuestionReviewProps) {
  const verdicts = parseTrueFalseAnswer(answer?.text)
  const hasAnswer = Object.keys(verdicts).length > 0
  const earned = answer?.score ?? null
  const scoreTone = earned == null || earned <= 0
    ? 'is-wrong'
    : earned >= question.score ? 'is-correct' : 'is-partial'
  return (
    <article>
      <div className="assignment-grading__question-head">
        <div>
          <strong>Câu {index + 1}</strong>
          <span className="is-tf">Đúng/Sai</span>
        </div>
        {hasAnswer ? (
          <em className={scoreTone}>
            {`${formatPoints(earned ?? 0)}/${formatPoints(question.score)} điểm`}
          </em>
        ) : (
          <em className="is-empty">Chưa trả lời</em>
        )}
      </div>
      <AssignmentRichContent
        content={question.content}
        figureUrls={figureUrls}
        figurePreviewUrls={figurePreviewUrls}
      />
      <StemVisualFigure visual={question.visual} />
      <div className="assignment-grading__tf" role="table" aria-label="Bài làm đúng/sai">
        {question.options?.map((option, optionIndex) => {
          const statementLabel = String.fromCharCode(97 + optionIndex)
          const studentValue = option.optionId ? verdicts[option.optionId] : undefined
          const keyIsTrue = option.isCorrect === true
          const rowState = studentValue === undefined
            ? 'is-empty'
            : studentValue === keyIsTrue ? 'is-correct' : 'is-wrong'
          const cellClass = (value: boolean) => {
            const picked = studentValue === value
            const isKey = keyIsTrue === value
            return [
              'assignment-grading__tf-cell',
              picked ? (isKey ? 'is-picked-ok' : 'is-picked-bad') : '',
              !picked && isKey ? 'is-key' : '',
            ].filter(Boolean).join(' ')
          }
          const cellTitle = (value: boolean) => {
            if (studentValue === value)
              return keyIsTrue === value ? 'Học sinh chọn · đúng' : 'Học sinh chọn · sai'
            return keyIsTrue === value ? 'Đáp án đúng' : undefined
          }
          return (
            <div
              key={option.optionId ?? option.label}
              className={`assignment-grading__tf-row ${rowState}`}
              role="row"
            >
              <b>{statementLabel})</b>
              <AssignmentRichContent
                content={option.content}
                figureUrls={figureUrls}
                figurePreviewUrls={figurePreviewUrls}
              />
              <span className={cellClass(true)} title={cellTitle(true)}>Đúng</span>
              <span className={cellClass(false)} title={cellTitle(false)}>Sai</span>
            </div>
          )
        })}
      </div>
    </article>
  )
}

/** Read-only review of a multiple-choice question: the student's choice against the key. */
export function MultipleChoiceQuestionReview({
  question,
  answer,
  index,
  hasStudent,
  figureUrls,
  figurePreviewUrls,
}: ObjectiveQuestionReviewProps) {
  const hasSelection = Boolean(answer?.selectedOptionLabel)
  const correct =
    hasSelection && answer?.selectedOptionLabel === question.correctOptionLabel
  const earned = answer?.score ?? (correct ? question.score : 0)
  return (
    <article>
      <div className="assignment-grading__question-head">
        <div>
          <strong>Câu {index + 1}</strong>
          <span className="is-mcq">Trắc nghiệm</span>
        </div>
        {hasSelection ? (
          <em className={correct ? 'is-correct' : 'is-wrong'}>
            {`${formatPoints(earned)}/${formatPoints(question.score)} điểm`}
          </em>
        ) : (
          <em className="is-empty">Chưa trả lời</em>
        )}
      </div>
      <AssignmentRichContent
        content={question.content}
        figureUrls={figureUrls}
        figurePreviewUrls={figurePreviewUrls}
      />
      <StemVisualFigure visual={question.visual} />
      <div className="assignment-grading__options">
        {question.options?.map((option) => (
          <div
            key={option.label}
            className={
              hasSelection && answer?.selectedOptionLabel === option.label
                ? correct
                  ? 'is-correct'
                  : 'is-wrong'
                : hasStudent && option.label === question.correctOptionLabel
                  ? 'is-key'
                  : ''
            }
          >
            <b>{option.label}</b>
            <AssignmentRichContent
              content={option.content}
              figureUrls={figureUrls}
              figurePreviewUrls={figurePreviewUrls}
            />
            {hasStudent && option.label === question.correctOptionLabel ? (
              <small className="assignment-grading__key-tag">Đáp án</small>
            ) : null}
          </div>
        ))}
      </div>
      {hasStudent ? null : (
        <p className="assignment-grading__correct-answer">
          Đáp án đúng: <b>{question.correctOptionLabel}</b>
        </p>
      )}
    </article>
  )
}
