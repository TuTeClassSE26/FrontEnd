import type { AttemptAnswer } from '../types/answer.types'

export function getAnsweredQuestionIds(answers: AttemptAnswer[]) {
  return new Set(answers
    .filter((answer) => Boolean(answer.optionId) || Boolean(answer.answerText?.trim()))
    .map((answer) => answer.questionId))
}
