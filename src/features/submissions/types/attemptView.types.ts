import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
/** Student attempt presentation data, independent of the assignment editor. */
export interface AttemptQuestion {
  visual?: PublishedStemVisual | null
  questionId: string
  assignmentId?: string
  type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY'
  selectionMode?: 'SINGLE' | 'MULTIPLE'
  content: string
  imageUrl?: string | null
  imageKey?: string | null
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  score?: number
  orderIndex?: number
  order?: number
  options: Array<{ optionId: string; content: string; label?: string }>
}

export interface AttemptAssignment {
  assignmentId: string
  classId: string
  title: string
  type: 'multiple_choice'
  topic: string
  deadline: string
  durationMinutes: number | null
  questionCount: number
  totalScore: number
  createdAt: string
  publicationStatus: 'published'
}
