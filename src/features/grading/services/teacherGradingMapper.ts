import type { SubmissionAttachment } from '../types/submissionAnnotation.types'
import type {
  SingleQuestionAiEvaluationResult,
  TeacherAssignmentGradingResponse,
  TeacherAttemptGradeResultResponse,
  TeacherGradingAnswer,
  TeacherGradingStudent,
  TeacherGradingStudentResponse,
  TeacherGradingViewData,
} from '../types/teacherGrading.types'
import { extractOverallSummary } from '../components/ai-grading/EssayQuestionAiGradingCard'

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

function extractFeedbackSummary(value: string | null): string {
  if (!value) return ''
  const parsed = parseAiFeedback(value)
  const feedback =
    (parsed as any)?.generalFeedback ??
    (parsed as any)?.feedback ??
    (parsed as any)?.teacherReviewReasons?.join?.('\n') ??
    ''
  return typeof feedback === 'string' ? extractOverallSummary(feedback) : ''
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
    answers: student.answers.map((answer) => {
      const aiFeedbackJson = stringifyAiFeedback(answer.aiFeedbackJson ?? (answer as any).aiFeedback ?? (answer as any).aiResult)
      const aiSuggestedScore = answer.aiSuggestedScore ?? (answer as any).AiSuggestedScore ?? null
      const score = answer.score ?? aiSuggestedScore ?? null
      const comment = answer.comment ?? answer.feedback ?? extractFeedbackSummary(aiFeedbackJson)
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
    saveState: 'idle',
  }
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
      type: question.questionType.toUpperCase() === 'ESSAY' ? 'essay' : 'multiple_choice',
      content: question.content,
      score: question.score,
      options: question.options.map((option) => ({ label: option.label, content: option.content })),
      correctOptionLabel: question.correctOptionLabel ?? undefined,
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
      return {
        ...answer,
        score: next.score ?? null,
        comment: next.comment ?? next.feedback ?? '',
        aiSuggestedScore: next.aiSuggestedScore ?? answer.aiSuggestedScore,
        aiFeedbackJson: stringifyAiFeedback(next.aiFeedbackJson) ?? answer.aiFeedbackJson,
        gradingStatus: next.gradingStatus ?? answer.gradingStatus,
        gradedBy: next.gradedBy ?? answer.gradedBy,
      } satisfies TeacherGradingAnswer
    }),
  }
}
