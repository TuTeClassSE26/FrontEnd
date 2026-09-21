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

export interface Rubric {
  rubricId: string
  assignmentId: string
  questionId?: string | null
  isOfficial: boolean
  sessionInfo?: SessionInfo | null
  steps: RubricStep[]
  finalAnswer?: string
  coreConcept?: string
  solutionMethodName?: string
  commonPitfalls?: string[]
  totalScore: number
  updatedAt: string
}

export interface StepEvaluationResult {
  stepNumber: number
  description: string
  maxScore: number
  awardedScore: number
  status: 'passed' | 'partial' | 'failed'
  feedback: string
}

export interface SingleQuestionEvaluationResult {
  questionId?: string | null
  score: number
  maxScore: number
  hasOfficialRubric: boolean
  warning?: string | null
  detectedAlternativeMethod: boolean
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
