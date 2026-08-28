import { AssignmentQuestionPlayer, type AssignmentQuestion } from '@/features/assignments'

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
  const questionNumber = question.order ?? question.orderIndex ?? 1
  return (
    <AssignmentQuestionPlayer
      questionNumber={questionNumber}
      content={question.content}
      imageKey={question.imageKey}
      imageUrl={question.imageUrl}
      options={question.options.map((option, index) => ({
        optionId: option.optionId,
        label: option.label ?? String.fromCharCode(65 + index),
        content: option.content,
      }))}
      selectedOptionId={selectedOptionId}
      flagged={flagged}
      isFirst={isFirst}
      isLast={isLast}
      onSelectOption={onAnswer}
      onToggleFlag={onFlag}
      onPrevious={onPrevious}
      onNext={onNext}
    />
  )
}
