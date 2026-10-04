import type { AssignmentGradingAnswer, AssignmentGradingQuestion } from '@/features/assignments'
import type { SingleQuestionEvaluationResult } from './essayGrading.types'
import type { SubmissionAttachment } from './submissionAnnotation.types'

export interface EssayQuestionAiGradingCardProps {
  question: AssignmentGradingQuestion
  answer: AssignmentGradingAnswer
  questionIndex: number
  attemptId?: string
  assignmentId?: string
  sessionTitle?: string
  aiResult?: SingleQuestionEvaluationResult|null
  onScoreChange: (score: number|null) => void
  onCommentChange: (comment: string) => void
  onAnswerChange?: (changes: Partial<AssignmentGradingAnswer>) => void
  onOpenAttachment?: (attachment: SubmissionAttachment, pageIndex: number) => void
  onOpenDocx?: (attachment: SubmissionAttachment) => void
  onAiGradeSingle?: (questionId: string) => void|Promise<void>
  isAiGradingSingle?: boolean
  gradingBusy?: boolean
}
