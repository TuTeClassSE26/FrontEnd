export type SubmissionFileKind = 'images' | 'docx_images' | 'docx_preview' | 'pdf'
export type AnnotationTool = 'pan' | 'pen' | 'line' | 'rect' | 'ellipse' | 'highlight' | 'note' | 'eraser'
export type AnnotationShape = 'line' | 'rect' | 'ellipse'
export type SubmissionViewMode = 'fit-page' | 'fit-width' | 'actual' | 'custom'
export type SubmissionPageLayout = 'single' | 'facing'

export const PEN_COLORS = ['#e34d42', '#216aba', '#1a1a1a', '#1e9a67'] as const
export const HIGHLIGHT_COLORS = ['#f4c430', '#7dcc6a', '#f48fb1', '#7ec8e3'] as const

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
  layerKey?: string
  attemptId?: string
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

export interface ShapeAnnotation {
  id: string
  type: 'shape'
  shape: AnnotationShape
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  width: number
}

export interface BlockNoteAnnotation {
  id: string
  type: 'block_note'
  blockIndex: number
  text: string
  color: string
}

export type SubmissionAnnotation = StrokeAnnotation | NoteAnnotation | ShapeAnnotation | BlockNoteAnnotation

export type ImageAnnotation = StrokeAnnotation | NoteAnnotation | ShapeAnnotation
