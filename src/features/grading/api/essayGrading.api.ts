import { apiClient } from '@/services/api/apiClient'
import { isAxiosError } from 'axios'
import { withRubricSource } from '../services/rubricProvenance'
import type {
BatchGradeJobStatus,
Rubric,
RubricMethod,
SingleQuestionEvaluationResult,
StudentOcrResult,
StudentSubmissionPayload,
SubmissionEvaluationResult,
} from '../types/essayGrading.types'
import { normalizeRubricPayload } from '../utils/normalizeRubricPayload'

export async function generateRubricApi(payload: {
  questionId?: string
  questionContent?: string
  maxScore?: number
  subject?: string
  grade?: number
  topic?: string
  assignmentId?: string
  sessionInfo?: Record<string, unknown>|null
  currentRubric?: Rubric|null
  teacherFeedback?: string
  rawSolution?: string|null
  existingSolutionKey?: string|null
}): Promise<Rubric> {
  try {
    const { data }=await apiClient.post<Rubric>('/api/v1/essay_grading/generate-rubric', payload, { timeout: 60_000 })
    return withRubricSource(normalizeRubricPayload(data), 'generated')
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) {
      const { data }=await apiClient.post<Rubric>('/api/v1/essay-grading/rubrics/generate', payload, { timeout: 60_000 })
      return withRubricSource(normalizeRubricPayload(data), 'generated')
    }
    throw err
  }
}

export async function saveRubricApi(payload: {
  rubricId?: string|null
  assignmentId: string
  questionId?: string|null
  isOfficial: boolean
  sessionInfo?: Record<string, unknown>|null
  steps: Array<{ stepNumber: number; description: string; maxScore: number; solutionKey?: string; criteria?: string }>
  methods?: RubricMethod[]
  finalAnswer?: string
  finalAnswerSource?: 'AI'|'TEACHER'
  solutionMethodName?: string
  coreConcept?: string
  strategySteps?: string[]
  commonPitfalls?: string[]
}): Promise<Rubric> {
  const isPersistedRubricId=Boolean(
    payload.rubricId&&
    payload.rubricId.trim()!==''&&
    !payload.rubricId.startsWith('rubric-')
  )

  if(isPersistedRubricId) {
    const { data }=await apiClient.put<Rubric>(`/api/v1/rubrics/${encodeURIComponent(payload.rubricId!.trim().toLowerCase())}`, payload)
    return withRubricSource(normalizeRubricPayload(data), 'persisted')
  }

  const { data }=await apiClient.post<Rubric>('/api/v1/rubrics', payload)
  return withRubricSource(normalizeRubricPayload(data), 'persisted')
}

export async function getRubricApi(assignmentId: string, questionId?: string|null): Promise<Rubric|null> {
  try {
    const res=await apiClient.get<Rubric>('/api/v1/rubrics', {
      params: { assignmentId, questionId },
      validateStatus: (status) => (status>=200&&status<300)||status===404,
    })
    if(res.status===404||!res.data) return null
    return withRubricSource(normalizeRubricPayload(res.data), 'persisted')
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) return null
    throw err
  }
}


export async function confirmAndRegradeApi(rubricId: string, applyRegrade: boolean): Promise<{
  rubricId: string
  isOfficial: boolean
  regradeTriggered: boolean
  batchJobId?: string|null
  message: string
}> {
  const { data }=await apiClient.post(`/api/v1/rubrics/${rubricId}/confirm-and-regrade`, { applyRegrade })
  return data
}

export async function ocrStudentAnswerApi(payload: { imageUrl?: string; base64Data?: string; fileName?: string }): Promise<StudentOcrResult> {
  try {
    const { data }=await apiClient.post<StudentOcrResult>('/api/v1/essay_grading/ocr-student-answer', payload, { timeout: 60_000 })
    return data
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) {
      const { data }=await apiClient.post<StudentOcrResult>('/api/v1/content_processing/ocr-student-answer', payload, { timeout: 60_000 })
      return data
    }
    throw err
  }
}

export async function submitStudentAnswerApi(payload: StudentSubmissionPayload): Promise<{
  submissionId: string
  studentId: string
  assignmentId: string
  status: string
  imageUrl?: string
  extractedText?: string
  extractedSteps: Array<{ stepNumber: number; text: string; formulaLatex?: string }>
  submittedAt: string
}> {
  const { data }=await apiClient.post('/api/v1/submissions/submit', payload)
  return data
}

export async function evaluateSingleQuestionApi(payload: {
  assignmentId?: string
  questionId?: string
  questionContent: string
  studentAnswerText?: string
  imageUrl?: string
  imageBase64?: string
  maxScore?: number
  studentSteps?: string[]
  rubric?: Rubric|null
  sessionInfo?: Record<string, unknown>|null
}): Promise<SingleQuestionEvaluationResult> {
  try {
    const { data }=await apiClient.post<SingleQuestionEvaluationResult>('/api/v1/essay_grading/evaluate-single-question', payload, { timeout: 60_000 })
    return data
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) {
      const { data }=await apiClient.post<SingleQuestionEvaluationResult>('/api/v1/essay-grading/evaluate-single', payload, { timeout: 60_000 })
      return data
    }
    throw err
  }
}

export async function gradeSubmissionApi(submissionIdOrAttemptId: string): Promise<SubmissionEvaluationResult> {
  const { data }=await apiClient.post<SubmissionEvaluationResult>('/api/v1/essay_grading/grade-submission', {
    submissionIdOrAttemptId,
  })
  return data
}

export async function startBatchGradeJobApi(assignmentId: string, isRegrade=false): Promise<BatchGradeJobStatus> {
  try {
    const { data }=await apiClient.post<BatchGradeJobStatus>('/api/v1/essay_grading/batch-grade-job', {
      assignmentId,
      isRegrade,
    })
    return data
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) {
      const { data }=await apiClient.post<BatchGradeJobStatus>(`/api/v1/teacher/assignments/${assignmentId}/grade-batch`, { isRegrade })
      return data
    }
    throw err
  }
}

export async function getBatchJobStatusApi(jobId: string, assignmentId?: string): Promise<BatchGradeJobStatus> {
  try {
    const { data }=await apiClient.get<BatchGradeJobStatus>(`/api/v1/essay_grading/batch-grade-job/${jobId}`)
    return data
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404&&assignmentId) {
      const { data }=await apiClient.get<BatchGradeJobStatus>(`/api/v1/teacher/assignments/${assignmentId}/grade-batch-status/${jobId}`)
      return data
    }
    throw err
  }
}

export async function publishGradesApi(assignmentId: string): Promise<{ assignmentId: string; publishedCount: number; publishedAt: string }> {
  const { data }=await apiClient.post('/api/v1/essay_grading/publish-grades', { assignmentId })
  return data
}

export async function generateRubricsBatchApi(payload: {
  jobId?: string|null
  assignmentId?: string|null
  questionIds?: string[]|null
}): Promise<{
  batchJobId: string
  status: string
  totalQuestions: number
  message: string
}> {
  try {
    const { data }=await apiClient.post('/api/v1/rubrics/generate-batch', payload)
    return data
  } catch(err: unknown) {
    if(isAxiosError(err)&&err.response?.status===404) {
      const { data }=await apiClient.post('/api/v1/essay-grading/rubrics/generate-batch', payload)
      return data
    }
    throw err
  }
}
