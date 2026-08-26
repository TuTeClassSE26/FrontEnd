export type AssignmentPublicationType = 'HOMEWORK' | 'EXAM'

export interface PublishAssignmentInput {
  classId: string
  assignmentType: AssignmentPublicationType
  title: string
  description: string | null
  sessionId: string | null
  durationMinutes: number | null
  deadline: string | null
  allowLateSubmission: boolean
}

export interface PublishAssignmentResponse {
  assignmentId: string
  status: 'PUBLISHED'
}

export interface AssignmentPublicationFormValue {
  assignmentType: AssignmentPublicationType
  title: string
  description: string
  sessionId: string | null
  durationMinutes: number | null
  deadline: string | null
  allowLateSubmission: boolean
}
