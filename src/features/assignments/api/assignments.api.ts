import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { TeacherAssignmentListItemResponseDto, TeacherAssignmentSummary } from '../types/assignment.types'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '../types/assignmentReview.types'
import { mapTeacherAssignmentsResponse } from '../services/assignmentMapper'
import { mapAssignmentQuestionResponse } from '../services/assignmentReviewMapper'

export const assignmentsApi = {
  async getTeacherAssignments(classId: string): Promise<TeacherAssignmentSummary[]> {
    const mockExamToan9A: TeacherAssignmentSummary = {
      assignmentId: 'mock-exam-anti-cheat',
      classId,
      lessonId: null,
      title: 'Bài kiểm tra 10 phút Toán 9A (10 Trắc nghiệm & 1 Tự luận)',
      assignmentType: 'MULTIPLE_CHOICE',
      isExam: true,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 10,
      allowLateSubmission: false,
      description: 'Bài kiểm tra 10 phút gồm 10 câu trắc nghiệm và 1 câu tự luận kèm Anti-Cheat Level 1.',
      sessionId: null,
      status: 'PUBLISHED',
      submittedCount: 0,
      totalStudentCount: 30,
      needsGradingCount: 0,
      session: null,
      importJobId: null,
    }

    try {
      const response = await apiClient.get<TeacherAssignmentListItemResponseDto[]>(assignmentEndpoints.teacherList, {
        params: { classId },
      })
      const mapped = mapTeacherAssignmentsResponse(response.data)
      if (!mapped.some((item) => item.assignmentId === 'mock-exam-anti-cheat')) {
        mapped.unshift(mockExamToan9A)
      }
      return mapped
    } catch {
      return [mockExamToan9A]
    }
  },

  async updateQuestion(jobId: string, questionId: string, input: UpdateAssignmentQuestionInput): Promise<AssignmentQuestion> {
    const response = await apiClient.patch<ExamImportReviewQuestionResponseDto>(assignmentEndpoints.question(jobId, questionId), {
      content: input.content,
      questionType: input.questionType,
      score: input.score,
      orderIndex: input.orderIndex,
      explanation: input.explanation ?? null,
      choices: input.options.map((option, index) => ({
        optionId: option.optionId || null,
        content: option.content,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: (option.orderIndex ?? 0) > 0 ? option.orderIndex! : index + 1,
      })),
    })
    return mapAssignmentQuestionResponse(response.data)
  },
}
