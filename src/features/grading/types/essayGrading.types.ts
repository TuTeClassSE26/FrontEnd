export interface RubricStep {
  stepNumber: number
  description: string
  maxScore: number
  solutionKey?: string
  criteria?: string
  /** false = supporting step: a student who skips it but gets the later steps right still earns it. Absent means mandatory. */
  isMandatory?: boolean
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
  /** Doubts the AI self-check still had about a generated draft; dropped once the teacher confirms. */
  reviewWarnings?: string[]
  totalScore: number
  updatedAt: string
}

export interface StepErrorResult {
  errorId: string
  errorCode: string
  category: string
  evidence: string
  expectedCorrection?: string | null
  rootErrorId?: string | null
  confidence?: number | null
  verificationStatus: string
  teacherNote?: string | null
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
  errors?: StepErrorResult[]
  teacherVerified?: boolean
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
