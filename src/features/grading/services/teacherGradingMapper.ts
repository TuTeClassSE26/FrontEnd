import type { SubmissionAttachment } from '../types/submissionAnnotation.types'
import type {
SingleQuestionAiEvaluationResult,
TeacherAssignmentGradingResponse,
TeacherAttemptGradeResultResponse,
TeacherGradingAnswer,
TeacherGradingQuestion,
TeacherGradingStudent,
TeacherGradingStudentResponse,
TeacherGradingViewData,
} from '../types/teacherGrading.types'
import { extractOverallSummary } from './normalizeAiResult'

export function getAiFeedbackComment(value: unknown): string {
  if (value == null) return ''
  let parsed = value
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed) } catch { return extractOverallSummary(parsed as string) }
  }
  if (!parsed || typeof parsed !== 'object') return ''
  if (Array.isArray(parsed)) {
    return [...new Set(parsed.map(step => step?.feedback ?? step?.Feedback).filter((text): text is string => typeof text === 'string' && Boolean(text.trim())))].join('\n')
  }
  const outer = parsed as Record<string, unknown>
  const metadata = outer.ai_result && typeof outer.ai_result === 'object' ? outer.ai_result : {}
  const feedback = { ...metadata, ...outer } as Record<string, unknown>
  const text = feedback.overallFeedback ?? feedback.overall_feedback ?? feedback.generalFeedback ?? feedback.GeneralFeedback ?? feedback.general_feedback ?? feedback.feedback ?? feedback.Feedback
  if (typeof text === 'string') return extractOverallSummary(text)
  const reasons = feedback.teacher_review_reasons ?? feedback.teacherReviewReasons
  return Array.isArray(reasons) ? reasons.filter(reason => typeof reason === 'string').join('\n') : ''
}

const AVATAR_COLORS = ['#6c8cff', '#e85d75', '#2f8f6b', '#7d5fd1', '#d98a2b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#6366f1']

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'HS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function mapTeacherGradingStatus(status: string): TeacherGradingStudent['status'] {
  if (status === 'Graded') return 'graded'
  if (status === 'Expired') return 'late'
  return 'needs_grading'
}

function isDocxAttachment(file: TeacherAssignmentGradingResponse['students'][number]['answers'][number]['attachments'][number]) {
  return file.kind === 'docx_preview'
    || /wordprocessingml/i.test(file.contentType)
    || /\.docx$/i.test(file.originalName)
    || /\.docx$/i.test(file.fileName)
}

function mapAttachment(file: TeacherAssignmentGradingResponse['students'][number]['answers'][number]['attachments'][number]): SubmissionAttachment {
  const isImage = file.kind === 'images' || file.contentType.startsWith('image/')
  if (isImage) {
    return {
      attachmentId: file.attachmentId,
      kind: 'images',
      title: file.originalName || file.fileName,
      description: 'Ảnh bài làm',
      imageUrls: [file.url],
      pageCount: 1,
    }
  }

  const previewUrl = file.previewUrl?.trim() || null
  if (isDocxAttachment(file) && !previewUrl) {
    return {
      attachmentId: file.attachmentId,
      kind: 'docx_preview',
      title: file.originalName || file.fileName,
      description: 'DOCX hỗn hợp',
      pageCount: 0,
    }
  }

  return {
    attachmentId: file.attachmentId,
    kind: 'pdf',
    title: file.originalName || file.fileName,
    description: previewUrl ? 'Bản xem PDF' : 'Tệp PDF',
    pdfUrl: previewUrl || file.url,
    pageCount: Math.max(file.pageCount || 1, 1),
  }
}

function stringifyAiFeedback(value: unknown): string | null {
  if (value == null || value === '') return null
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function parseAiFeedback(value: string | null): SingleQuestionAiEvaluationResult | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed as SingleQuestionAiEvaluationResult : null
  } catch {
    return null
  }
}

function mapStudent(student: TeacherGradingStudentResponse, index: number): TeacherGradingStudent {
  return {
    studentId: student.studentId,
    attemptId: student.attemptId,
    name: student.name,
    initials: initialsOf(student.name),
    color: AVATAR_COLORS[index % AVATAR_COLORS.length],
    submittedAt: student.submittedAt
      ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(student.submittedAt))
      : '—',
    status: mapTeacherGradingStatus(student.status),
    generalComment: student.generalComment ?? '',
    violationCount: student.violationCount ?? 0,
    answers: student.answers.map((answer) => {
      const legacy = answer as typeof answer & { aiFeedback?: unknown; aiResult?: unknown; AiSuggestedScore?: number | null }
      const aiFeedbackJson = stringifyAiFeedback(answer.aiFeedbackJson ?? legacy.aiFeedback ?? legacy.aiResult)
      const aiSuggestedScore = answer.aiSuggestedScore ?? legacy.AiSuggestedScore ?? null
      const useAi = aiSuggestedScore != null && (answer.gradingStatus === 'AI_SUGGESTED' || (answer.score == null && answer.gradedBy !== 'TEACHER_MANUAL'))
      const score = useAi ? aiSuggestedScore : answer.score ?? null
      const comment = useAi ? getAiFeedbackComment(aiFeedbackJson) : answer.comment ?? answer.feedback ?? ''
      return {
        questionId: answer.questionId,
        selectedOptionLabel: answer.selectedOptionLabel ?? undefined,
        text: answer.answerText ?? '',
        score,
        comment: comment ?? '',
        aiSuggestedScore,
        aiFeedbackJson,
        gradingStatus: answer.gradingStatus ?? (aiSuggestedScore != null ? 'AI_SUGGESTED' : null),
        gradedBy: answer.gradedBy ?? null,
        aiResult: parseAiFeedback(aiFeedbackJson),
        attachments: (answer.attachments ?? [])
          .filter((file) => Boolean(file.previewUrl || file.url) || isDocxAttachment(file))
          .map(mapAttachment),
      }
    }),
    finalScore: student.finalScore ?? null,
    subtotal: student.subtotal ?? 0,
    mcqEarned: student.mcqEarned ?? 0,
    mcqMax: student.mcqMax ?? 0,
    essayEarned: student.essayEarned ?? 0,
    essayMax: student.essayMax ?? 0,
    pendingEssayCount: student.pendingEssayCount ?? 0,
    version: student.version,
    gradesPublishedAt: student.gradesPublishedAt ?? null,
    saveState: 'idle',
  }
}

function mapQuestionType(questionType: string): TeacherGradingQuestion['type'] {
  const normalized = (questionType ?? '').trim().toUpperCase()
  if (normalized === 'ESSAY') return 'essay'
  if (normalized === 'TRUE_FALSE') return 'true_false'
  return 'multiple_choice'
}

export function mapTeacherGradingResponse(data: TeacherAssignmentGradingResponse): TeacherGradingViewData {
  return {
    assignmentId: data.assignmentId,
    title: data.title,
    className: data.className,
    deadline: data.deadline ?? null,
    totalScore: data.totalScore,
    importJobId: data.importJobId,
    figureUrls: data.figureUrls,
    figurePreviewUrls: data.figurePreviewUrls,
    questions: data.questions.map((question) => ({
      questionId: question.questionId,
      type: mapQuestionType(question.questionType),
      content: question.content,
      score: question.score,
      options: question.options.map((option) => ({
        optionId: option.optionId,
        label: option.label,
        content: option.content,
        isCorrect: option.isCorrect,
      })),
      correctOptionLabel: question.correctOptionLabel ?? undefined,
      hasRubric: question.hasRubric ?? true,
      visual: question.visual ?? null,
    })),
    students: data.students.map(mapStudent),
  }
}

export function applyGradeSnapshot(
  student: TeacherGradingStudent,
  result: TeacherAttemptGradeResultResponse,
): TeacherGradingStudent {
  const answersByQuestion = new Map((result.answers ?? []).map((answer) => [answer.questionId, answer]))
  return {
    ...student,
    status: mapTeacherGradingStatus(result.status),
    generalComment: result.generalComment ?? student.generalComment,
    finalScore: result.score ?? null,
    subtotal: result.subtotal ?? student.subtotal,
    pendingEssayCount: result.pendingEssayCount ?? student.pendingEssayCount,
    version: result.version ?? student.version,
    saveState: 'saved',
    answers: student.answers.map((answer) => {
      const next = answersByQuestion.get(answer.questionId)
      if (!next) return answer
      const aiFeedbackJson = next.aiFeedbackJson !== undefined
        ? stringifyAiFeedback(next.aiFeedbackJson)
        : answer.aiFeedbackJson ?? null
      return {
        ...answer,
        score: next.score ?? null,
        comment: next.comment ?? next.feedback ?? '',
        aiSuggestedScore: next.aiSuggestedScore !== undefined ? next.aiSuggestedScore : answer.aiSuggestedScore,
        aiFeedbackJson,
        aiResult: parseAiFeedback(aiFeedbackJson),
        gradingStatus: next.gradingStatus ?? answer.gradingStatus,
        gradedBy: next.gradedBy ?? answer.gradedBy,
      } satisfies TeacherGradingAnswer
    }),
  }
}
