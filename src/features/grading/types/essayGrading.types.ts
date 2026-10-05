export interface RubricStep {
  stepNumber: number
  description: string
  maxScore: number
  solutionKey?: string
  criteria?: string
}

export interface SessionInfo {
  className?: string
  gradeLevel?: string
  subject?: string
  chapterTitle?: string
  lessonTitle?: string
  learningObjectives?: string
}

export interface RubricMethod {
  methodId?: string
  methodName: string
  isPrimary: boolean
  steps: RubricStep[]
}

export interface Rubric {
  rubricId: string
  assignmentId: string
  questionId?: string | null
  isOfficial: boolean
  sessionInfo?: SessionInfo | null
  steps: RubricStep[]
  methods?: RubricMethod[]
  finalAnswer?: string
  finalAnswerSource?: 'AI' | 'TEACHER'
  coreConcept?: string
  solutionMethodName?: string
  strategySteps?: string[]
  commonPitfalls?: string[]
  totalScore: number
  updatedAt: string
}

export interface StepEvaluationResult {
  stepNumber: number
  stepName?: string | null
  matchedKeyStepId?: string | null
  matchedMethodId?: string | null
  description: string
  maxScore: number | null
  awardedScore: number | null
  deduction?: number | null
  status: 'passed' | 'correct' | 'partial' | 'failed' | 'incorrect' | string
  feedback: string
  evidence?: string | null
  confidence?: number | null
  verifierType?: string | null
  consequentialError: boolean
  isFirstMeaningfulError: boolean
}

export interface SingleQuestionEvaluationResult {
  questionId?: string | null
  score: number
  totalAwardedScore?: number
  maxScore: number
  hasOfficialRubric: boolean
  warning?: string | null
  reviewStatus?: string | null
  teacherReviewReasons?: string[] | null
  detectedAlternativeMethod: boolean
  referenceId?: string | null
  referenceVersion?: number | null
  detectedMethodId?: string | null
  methodMatchConfidence?: number | null
  detectedMethodName?: string | null
  generalFeedback: string
  stepResults: StepEvaluationResult[]
}

export interface SubmissionEvaluationResult {
  submissionIdOrAttemptId: string
  studentId: string
  studentName: string
  totalScore: number
  maxScore: number
  status: string
  evaluatedQuestions: SingleQuestionEvaluationResult[]
  generalFeedback: string
}

export interface BatchGradeJobStatus {
  jobId: string
  assignmentId: string
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  completedCount: number
  totalCount: number
  progressPercentage: number
  startedAt: string
  completedAt?: string | null
}

export interface StudentOcrResult {
  extractedText: string
  studentSteps: {
    stepNumber: number
    text: string
    formulaLatex?: string
  }[]
  confidence: number
}

export interface StudentSubmissionPayload {
  studentId: string
  assignmentId: string
  questionId?: string
  answerText?: string
  imageUrl?: string
  fileName?: string
}

export function normalizeSingleRubricStep(s: any, idx: number): RubricStep {
  if (!s) {
    return {
      stepNumber: idx + 1,
      description: '',
      maxScore: 0,
      solutionKey: '',
      criteria: '',
    }
  }

  const stepNumber = s.stepNumber ?? s.step_number ?? s.stepOrder ?? s.step_order ?? s.stepIndex ?? idx + 1
  const parseScoreValue = (val: any): number => {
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

  const rawDesc = String(s.description ?? s.name ?? s.content ?? s.text ?? '').trim()
  const rawKey = String(
    s.solutionKey
    ?? s.solution_key
    ?? s.expectedOutcome
    ?? s.expected_outcome
    ?? s.criteria
    ?? '',
  ).trim()
  const rawCriteria = String(s.criteria ?? '').trim()

  let description = rawDesc
  let solutionKey = rawKey

  // If solutionKey is missing but name and description were both provided as separate fields
  if (!solutionKey && s.name && s.description && String(s.name).trim() !== String(s.description).trim()) {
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

  return {
    stepNumber,
    description,
    maxScore,
    solutionKey,
    criteria,
  }
}

export function normalizeRubricPayload(raw: any): Rubric {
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

  const rawSteps = Array.isArray(raw.steps)
    ? raw.steps
    : Array.isArray(raw.checkpoints)
    ? raw.checkpoints
    : []

  const normalizedSteps: RubricStep[] = rawSteps.map(normalizeSingleRubricStep)

  const rawMethods = Array.isArray(raw.methods)
    ? raw.methods
    : Array.isArray(raw.alternative_methods)
    ? raw.alternative_methods
    : Array.isArray(raw.alternativeMethods)
    ? raw.alternativeMethods
    : []

  const normalizedMethods: RubricMethod[] = rawMethods.map((m: any) => ({
    methodId: m.methodId ?? m.method_id ?? undefined,
    methodName: m.methodName ?? m.method_name ?? '',
    isPrimary: Boolean(m.isPrimary ?? m.is_primary),
    steps: (Array.isArray(m.steps) ? m.steps : Array.isArray(m.checkpoints) ? m.checkpoints : []).map(normalizeSingleRubricStep),
  }))

  // Ensure total score calculation uses ONLY the primary method (or first method if none set primary)
  // NEVER sum step scores across multiple alternative methods.
  const primaryMethod = normalizedMethods.find((m) => m.isPrimary) || normalizedMethods[0]
  const effectiveSteps =
    normalizedMethods.length > 0 && primaryMethod?.steps?.length
      ? primaryMethod.steps
      : normalizedSteps

  const primaryTotalScore = effectiveSteps.reduce(
    (sum, s) => sum + (Number(s.maxScore) || 0),
    0
  )

  const rawTotalScore =
    typeof raw.totalScore === 'number'
      ? raw.totalScore
      : typeof raw.total_score === 'number'
      ? raw.total_score
      : 0

  const finalTotalScore = primaryTotalScore > 0 ? primaryTotalScore : rawTotalScore

  const finalAnswer =
    raw.finalAnswer ??
    raw.final_answer ??
    raw.solutionSummary ??
    raw.solution_summary ??
    ''

  const coreConcept = raw.coreConcept ?? raw.core_concept ?? ''
  const solutionMethodName =
    raw.solutionMethodName ?? raw.solution_method_name ?? (primaryMethod?.methodName || '')
  const strategySteps = Array.isArray(raw.strategySteps)
    ? raw.strategySteps
    : Array.isArray(raw.strategy_steps)
    ? raw.strategy_steps
    : []
  const commonPitfalls = Array.isArray(raw.commonPitfalls)
    ? raw.commonPitfalls
    : Array.isArray(raw.common_pitfalls)
    ? raw.common_pitfalls
    : []

  return {
    rubricId: String(raw.rubricId ?? raw.RubricId ?? raw.rubric_id ?? raw.id ?? '').trim().toLowerCase(),
    assignmentId: raw.assignmentId ?? raw.assignment_id ?? '',
    questionId: raw.questionId ?? raw.question_id ?? null,
    isOfficial: Boolean(raw.isOfficial ?? raw.is_official),
    sessionInfo: raw.sessionInfo ?? raw.session_info ?? null,
    steps: effectiveSteps,
    methods: normalizedMethods.length > 0 ? normalizedMethods : undefined,
    finalAnswer,
    finalAnswerSource: raw.finalAnswerSource ?? raw.final_answer_source ?? (finalAnswer ? 'AI' : 'TEACHER'),
    coreConcept,
    solutionMethodName,
    strategySteps,
    commonPitfalls,
    totalScore: finalTotalScore,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? new Date().toISOString(),
  }
}
