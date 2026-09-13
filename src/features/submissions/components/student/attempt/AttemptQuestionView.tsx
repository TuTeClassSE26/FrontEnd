import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import type { AttemptQuestion as AssignmentQuestion } from '../../../types/attemptView.types'

interface Props {
  question: AssignmentQuestion
  selectedOptionId?: string
  answerText?: string
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  readOnly?: boolean
  disabled?: boolean
  onAnswer: (optionId: string) => void
  onAnswerTextChange: (answerText: string) => void
  onFlag: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AttemptQuestionView({
  question,
  selectedOptionId,
  answerText,
  flagged,
  isFirst,
  isLast,
  readOnly,
  disabled,
  onAnswer,
  onAnswerTextChange,
  onFlag,
  onPrevious,
  onNext,
}: Props) {
  const isLocked = Boolean(readOnly || disabled)
  const questionNumber = question.order ?? question.orderIndex ?? 1
  return (
    <AssignmentQuestionPlayer
      mode={isLocked ? 'readonly' : 'interactive'}
      questionNumber={questionNumber}
      questionType={question.type}
      selectionMode={question.selectionMode}
      content={question.content}
      imageKey={question.imageKey}
      imageUrl={question.imageUrl}
      options={question.options.map((option, index) => ({
        optionId: option.optionId,
        label: option.label ?? String.fromCharCode(65 + index),
        content: option.content,
      }))}
      selectedOptionId={selectedOptionId}
      answerText={answerText}
      flagged={flagged}
      isFirst={isFirst}
      isLast={isLast}
      onSelectOption={onAnswer}
      onAnswerTextChange={onAnswerTextChange}
      onToggleFlag={onFlag}
      onPrevious={onPrevious}
      onNext={onNext}
    />
  )
}
