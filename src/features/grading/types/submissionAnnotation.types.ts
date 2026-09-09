export type SubmissionFileKind = 'images' | 'docx_images' | 'docx_preview' | 'pdf'
export type AnnotationTool = 'pan' | 'pen' | 'highlight' | 'note' | 'eraser'
export type SubmissionViewMode = 'fit-page' | 'fit-width' | 'actual' | 'custom'

export interface SubmissionMediaDimensions {
  width: number
  height: number
}

export interface SubmissionAttachment {
  attachmentId: string
  kind: SubmissionFileKind
  title: string
  description: string
  imageUrls?: string[]
  pdfUrl?: string
  pageCount: number
}

export interface AnnotationContext {
  assignmentId: string
  studentId: string
  questionId: string
  attachmentId: string
  pageIndex: number
}

export interface StrokeAnnotation {
  id: string
  type: 'stroke'
  tool: 'pen' | 'highlight'
  color: string
  width: number
  points: Array<{ x: number; y: number }>
}

export interface NoteAnnotation {
  id: string
  type: 'note'
  x: number
  y: number
  text: string
  color: string
}

export type SubmissionAnnotation = StrokeAnnotation | NoteAnnotation
