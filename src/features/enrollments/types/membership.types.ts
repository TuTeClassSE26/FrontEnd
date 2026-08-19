export type JoinPreviewStatus = 'Available' | 'AlreadyJoined' | 'Pending'

export interface JoinClassPreview {
  classId: string
  className: string
  subjectName: string
  gradeLevel: string
  teacherDisplayName: string
  imageUrl: string | null
  requireStudentApproval: boolean
  status: JoinPreviewStatus
}

export interface JoinClassResult {
  classId: string
  classStudentId: string
  studentId: string
  className: string
  enrollmentStatus: 'Active' | 'Pending'
  joinedAt: string
}

export interface ClassMember {
  userId: string
  fullName: string
  avatarUrl?: string | null
}

export interface ClassMembers {
  classId: string
  className: string
  teacher: ClassMember & { teacherId: string }
  students: Array<ClassMember & { studentId: string; joinedAt: string }>
  totalStudents: number
}
