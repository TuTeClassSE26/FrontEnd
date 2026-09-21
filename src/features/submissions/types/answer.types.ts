import type { StudentAnswerAttachmentResponse } from './studentAttemptApi.types'

export interface AttemptAnswer {
  questionId: string
  optionId: string | null
  answerText: string | null
  savedAt: string
  attachments?: StudentAnswerAttachmentResponse[]
}
