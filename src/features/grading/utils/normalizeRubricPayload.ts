import type {
  Rubric,
  RubricMethod,
  RubricStep,
  SessionInfo,
} from '../types/essayGrading.types'

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
const text = (value: unknown) => (value == null ? '' : String(value))
const optionalText = (value: unknown) =>
  value == null ? undefined : String(value)
function normalizeSessionInfo(value: unknown): SessionInfo | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const data = record(value)
  return {
    className: optionalText(data.className),
    gradeLevel: optionalText(data.gradeLevel),
    subject: optionalText(data.subject),
    chapterTitle: optionalText(data.chapterTitle),
    lessonTitle: optionalText(data.lessonTitle),
    learningObjectives: optionalText(data.learningObjectives),
  }
}

export function normalizeSingleRubricStep(
  input: unknown,
  idx: number,
): RubricStep {
  const s = record(input)
  if (!input) {
    return {
      stepNumber: idx + 1,
      description: '',
      maxScore: 0,
      solutionKey: '',
      criteria: '',
    }
  }

  const stepNumber =
    s.stepNumber ?? s.step_number ?? s.stepOrder ?? s.step_order ?? s.stepIndex ?? idx + 1
  const parseScoreValue = (val: unknown): number => {
    if (typeof val === 'number' && !isNaN(val) && val >= 0) return val
    if (typeof val === 'string' && val.trim()) {
      const num = parseFloat(val)
      if (!isNaN(num) && num >= 0) return num
    }
    return 0
  }

  const maxScore =
    parseScoreValue(s.maxScore) ||
    parseScoreValue(s.max_score) ||
    parseScoreValue(s.score) ||
    0

  const rawDesc = String(
    s.description ?? s.name ?? s.content ?? s.text ?? '',
  ).trim()
  const rawKey = String(
    s.solutionKey ??
      s.solution_key ??
      s.expectedOutcome ??
      s.expected_outcome ??
      s.criteria ??
      '',
  ).trim()
  const rawCriteria = String(s.criteria ?? '').trim()

  let description = rawDesc
  let solutionKey = rawKey

  // If solutionKey is missing but name and description were both provided as separate fields
  if (
    !solutionKey &&
    s.name &&
    s.description &&
    String(s.name).trim() !== String(s.description).trim()
  ) {
    description = String(s.name).trim()
    solutionKey = String(s.description).trim()
  }

  // Prevent solutionKey from duplicating description
  if (solutionKey === description) {
    solutionKey = ''
  }

  // Prevent criteria from duplicating description or solutionKey
  let criteria = rawCriteria
  if (criteria === description || criteria === solutionKey) {
    criteria = ''
  }

  const isMandatory = (s.isMandatory ?? s.is_mandatory) !== false

  return {
    stepNumber: Number(stepNumber) || idx + 1,
    description,
    maxScore,
    solutionKey,
    criteria,
    ...(isMandatory ? {} : { isMandatory: false }),
  }
}

export function normalizeRubricPayload(input: unknown): Rubric {
  let raw = input
  if (!raw) {
    return {
      rubricId: '',
      assignmentId: '',
      questionId: null,
      isOfficial: false,
      sessionInfo: null,
      steps: [],
      methods: [],
      finalAnswer: '',
      finalAnswerSource: 'AI',
      coreConcept: '',
      solutionMethodName: '',
      strategySteps: [],
      commonPitfalls: [],
      reviewWarnings: [],
      totalScore: 0,
      updatedAt: new Date().toISOString(),
    }
  }

  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      // return empty normalized structure if string parse fails
      return normalizeRubricPayload(null)
    }
  }

  const data = record(raw)
  const rawSteps = Array.isArray(data.steps)
    ? data.steps
    : Array.isArray(data.checkpoints)
      ? data.checkpoints
      : []

  const normalizedSteps: RubricStep[] = rawSteps.map(normalizeSingleRubricStep)

  const rawMethods = Array.isArray(data.methods)
    ? data.methods
    : Array.isArray(data.alternative_methods)
      ? data.alternative_methods
      : Array.isArray(data.alternativeMethods)
        ? data.alternativeMethods
        : []

  const normalizedMethods: RubricMethod[] = rawMethods.map((input: unknown) => {
    const m = record(input)
    return {
      methodId: optionalText(m.methodId ?? m.method_id),
      methodName: text(m.methodName ?? m.method_name),
      isPrimary: Boolean(m.isPrimary ?? m.is_primary),
      steps: (Array.isArray(m.steps)
        ? m.steps
        : Array.isArray(m.checkpoints)
          ? m.checkpoints
          : []
      ).map(normalizeSingleRubricStep),
    }
  })

  // Ensure total score calculation uses ONLY the primary method (or first method if none set primary)
  // NEVER sum step scores across multiple alternative methods.
  const primaryMethod =
    normalizedMethods.find((m) => m.isPrimary) || normalizedMethods[0]
  const effectiveSteps =
    normalizedMethods.length > 0 && primaryMethod?.steps?.length
      ? primaryMethod.steps
      : normalizedSteps

  const primaryTotalScore = effectiveSteps.reduce(
    (sum, s) => sum + (Number(s.maxScore) || 0),
    0,
  )

  const rawTotalScore =
    typeof data.totalScore === 'number'
      ? data.totalScore
      : typeof data.total_score === 'number'
        ? data.total_score
        : 0

  const finalTotalScore =
    primaryTotalScore > 0 ? primaryTotalScore : rawTotalScore

  const finalAnswer =
    data.finalAnswer ??
    data.final_answer ??
    data.solutionSummary ??
    data.solution_summary ??
    ''
  const finalAnswerSource = data.finalAnswerSource ?? data.final_answer_source

  const coreConcept = data.coreConcept ?? data.core_concept ?? ''
  const solutionMethodName =
    data.solutionMethodName ??
    data.solution_method_name ??
    (primaryMethod?.methodName || '')
  const strategySteps = Array.isArray(data.strategySteps)
    ? data.strategySteps
    : Array.isArray(data.strategy_steps)
      ? data.strategy_steps
      : []
  const commonPitfalls = Array.isArray(data.commonPitfalls)
    ? data.commonPitfalls
    : Array.isArray(data.common_pitfalls)
      ? data.common_pitfalls
      : []

  const reviewWarnings = Array.isArray(data.reviewWarnings)
    ? data.reviewWarnings
    : Array.isArray(data.review_warnings)
      ? data.review_warnings
      : []

  return {
    rubricId: String(
      data.rubricId ?? data.RubricId ?? data.rubric_id ?? data.id ?? '',
    )
      .trim()
      .toLowerCase(),
    assignmentId: text(data.assignmentId ?? data.assignment_id),
    questionId: optionalText(data.questionId ?? data.question_id) ?? null,
    isOfficial: Boolean(data.isOfficial ?? data.is_official),
    sessionInfo: normalizeSessionInfo(data.sessionInfo ?? data.session_info),
    steps: effectiveSteps,
    methods: normalizedMethods.length > 0 ? normalizedMethods : undefined,
    finalAnswer: text(finalAnswer),
    finalAnswerSource:
      finalAnswerSource === 'AI' || finalAnswerSource === 'TEACHER'
        ? finalAnswerSource
        : finalAnswer ? 'AI' : 'TEACHER',
    coreConcept: text(coreConcept),
    solutionMethodName: text(solutionMethodName),
    strategySteps: strategySteps.map(text),
    commonPitfalls: commonPitfalls.map(text).filter(pitfall => pitfall.trim() !== ''),
    reviewWarnings: reviewWarnings.map(text).filter(warning => warning.trim() !== ''),
    totalScore: finalTotalScore,
    updatedAt:
      text(data.updatedAt ?? data.updated_at) || new Date().toISOString(),
  }
}
