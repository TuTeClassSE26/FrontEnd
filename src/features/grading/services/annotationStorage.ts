import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

const prefix = 'tuteclass.mock.submission-annotations.v1'

export function annotationStorageKey(context: AnnotationContext) {
  return `${prefix}:${context.assignmentId}:${context.studentId}:${context.questionId}:${context.attachmentId}:${context.pageIndex}`
}

export function readAnnotations(context: AnnotationContext): SubmissionAnnotation[] {
  try {
    const saved = localStorage.getItem(annotationStorageKey(context))
    return saved ? JSON.parse(saved) as SubmissionAnnotation[] : []
  } catch { return [] }
}

export function saveAnnotations(context: AnnotationContext, annotations: SubmissionAnnotation[]) {
  try { localStorage.setItem(annotationStorageKey(context), JSON.stringify(annotations)); return true } catch { return false }
}
