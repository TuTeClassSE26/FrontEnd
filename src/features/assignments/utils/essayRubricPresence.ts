/**
 * An essay question can be published without a rubric, but AI grading then refuses it
 * ("Câu này chưa có barem"). Mirrors the Backend rule: a rubric counts only when it has at
 * least one step/checkpoint, directly or inside one of its methods.
 */
export function hasRubricSteps(rubric: string | object | null | undefined): boolean {
  if (!rubric) return false
  let value: unknown = rubric
  if (typeof rubric === 'string') {
    try { value = JSON.parse(rubric) } catch { return false }
  }
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  const nonEmpty = (item: unknown) => Array.isArray(item) && item.length > 0
  if (nonEmpty(record.steps) || nonEmpty(record.checkpoints)) return true
  return Array.isArray(record.methods) && record.methods.some(method =>
    Boolean(method) && typeof method === 'object'
      && (nonEmpty((method as Record<string, unknown>).steps) || nonEmpty((method as Record<string, unknown>).checkpoints)))
}

interface QuestionWithRubric {
  type?: string
  questionType?: string
  rubric?: string | object | null
}

export function essaysWithoutRubric(questions: QuestionWithRubric[]): number[] {
  return questions
    .map((question, index) => ({ question, number: index + 1 }))
    .filter(({ question }) => (question.type ?? question.questionType ?? '').toUpperCase() === 'ESSAY'
      && !hasRubricSteps(question.rubric))
    .map(({ number }) => number)
}
