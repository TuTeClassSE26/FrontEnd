export interface TeacherReferenceContext { assignmentId: string; questionId: string }
export interface TeacherReferenceAttachment {
  attachmentId: string
  orderIndex: number
  kind: 'image' | 'pdf' | 'docx'
  source: { key: string }
  fileName: string
  contentType: string
}
export interface TeacherReferenceExtraction {
  schemaVersion: number
  assignmentId: string
  questionId: string
  jobId: string
  referenceVersion: number
  status: 'ready' | 'reviewRequired'
  rawSolution: string | null
  teacherReference: {
    text?: string
    attachments?: Array<{ attachmentId?: string; fileName?: string; mmd?: string | null; figures?: unknown[]; status?: string; error?: unknown }>
  }
  processed: unknown
}
export interface TeacherReferenceState {
  referenceVersion: number
  jobId: string
  text: string
  attachments: TeacherReferenceAttachment[]
  status: 'empty' | 'draft' | 'extracting' | 'ready' | 'reviewRequired' | 'approved' | 'extractionFailed'
  approvedSolution: string | null
  extraction: TeacherReferenceExtraction | null
  extractionStartedAt: string | null
}
