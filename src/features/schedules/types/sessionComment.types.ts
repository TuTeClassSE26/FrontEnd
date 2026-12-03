export type SessionCommentAuthorRole = 'Teacher' | 'Student'

export interface SessionCommentAuthorDto {
  userId: string
  fullName: string
  avatarUrl?: string | null
  role: SessionCommentAuthorRole
}

/** A root comment carries its replies (one reply level); a reply has an empty `replies` list. */
export interface SessionCommentDto {
  commentId: string
  parentCommentId?: string | null
  content: string
  author: SessionCommentAuthorDto
  createdAt: string
  updatedAt?: string | null
  isEdited: boolean
  canEdit: boolean
  canDelete: boolean
  replies: SessionCommentDto[]
}

export interface SessionCommentListDto {
  canComment: boolean
  cannotCommentReason?: string | null
  comments: SessionCommentDto[]
}

export interface CreateSessionCommentPayload {
  content: string
  parentCommentId?: string | null
}

export interface UpdateSessionCommentPayload {
  content: string
}

/** Limits enforced by the API validators. */
export const SESSION_LESSON_LIMITS = {
  title: 255,
  contentSummary: 5000,
  teacherNote: 2000,
  comment: 2000,
} as const
