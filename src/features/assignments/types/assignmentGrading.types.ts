export type {
  AssignmentGradingAnswer,
  AssignmentGradingMockData,
  AssignmentGradingQuestion,
  AssignmentGradingStudent,
  AssignmentGradingStudentStatus,
  SaveTeacherAttemptGradesRequest,
  TeacherAssignmentGradingResponse,
  TeacherAttemptGradeResultResponse,
  TeacherGradingAnswerResponse,
  TeacherGradingAttachmentResponse,
  TeacherGradingOptionResponse,
  TeacherGradingQuestionResponse,
  TeacherGradingStudentResponse,
} from '@/features/grading/types/teacherGrading.types'

export interface UnpublishExamResultResponse {
  assignmentId: string
  jobId: string
  classId: string
  assignmentStatus: string
  jobStatus: string
}
