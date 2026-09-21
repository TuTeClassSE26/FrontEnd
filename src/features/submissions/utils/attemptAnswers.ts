import type { AttemptAnswer } from '../types/answer.types'
import type { StudentAnswerAttachmentResponse } from '../types/studentAttemptApi.types'

export function getAnsweredQuestionIds(answers: AttemptAnswer[]) {
  return new Set(answers
    .filter((answer) => Boolean(answer.optionId) || Boolean(answer.answerText?.trim()) || Boolean(answer.attachments?.length))
    .map((answer) => answer.questionId))
}

export function filesByQuestionId(answers: AttemptAnswer[]) {
  const map = new Map<string, StudentAnswerAttachmentResponse[]>()
  for (const answer of answers) {
    if (answer.attachments?.length) map.set(answer.questionId, answer.attachments)
  }
  return map
}
