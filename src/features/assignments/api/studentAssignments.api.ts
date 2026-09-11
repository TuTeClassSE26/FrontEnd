import { apiClient } from '@/services/api/apiClient'
import type { StudentExamDetailResponse, StudentExamSummaryResponse } from '../types/studentExamApi.types'

export async function getStudentExams(classId?: string): Promise<StudentExamSummaryResponse[]> {
  const mockExam: StudentExamSummaryResponse = {
    examId: 'mock-exam-anti-cheat',
    classId: classId ?? 'class-toan-9a',
    name: 'Bài kiểm tra 10 phút Toán 9A (10 Trắc nghiệm & 1 Tự luận)',
    description: 'Bài kiểm tra 10 phút gồm 10 câu trắc nghiệm và 1 câu tự luận kèm Anti-Cheat Level 1.',
    className: 'Toán 9A',
    subjectName: 'Toán học',
    questionCount: 11,
    durationMinutes: 10,
    totalScore: 10,
    availableFrom: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    availableUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    attemptStatus: 'NotStarted',
    latestAttemptId: null,
    allowViewScore: true,
    allStudentsCompleted: false,
  }

  try {
    const list = (await apiClient.get<StudentExamSummaryResponse[]>('/api/student/exams', {
      params: classId ? { classId } : undefined,
    })).data
    if (!list.some((item) => item.examId === 'mock-exam-anti-cheat')) {
      list.unshift(mockExam)
    }
    return list
  } catch {
    return [mockExam]
  }
}

export async function getStudentExamDetail(examId: string): Promise<StudentExamDetailResponse> {
  if (examId === 'mock-exam-anti-cheat') {
    return {
      examId: 'mock-exam-anti-cheat',
      classId: 'class-toan-9a',
      name: 'Bài kiểm tra 10 phút Toán 9A (10 Trắc nghiệm & 1 Tự luận)',
      description: 'Bài kiểm tra 10 phút gồm 10 câu trắc nghiệm và 1 câu tự luận kèm Anti-Cheat Level 1.',
      className: 'Toán 9A',
      subjectName: 'Toán học',
      questionCount: 11,
      durationMinutes: 10,
      totalScore: 10,
      availableFrom: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      availableUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      attemptStatus: 'NotStarted',
      currentAttemptId: null,
      allowViewScore: true,
      allStudentsCompleted: false,
    }
  }
  return (await apiClient.get<StudentExamDetailResponse>(`/api/student/exams/${examId}`)).data
}

export const studentAssignmentKeys = {
  all: ['student-assignments'] as const,
  list: (classId: string | null) => [...studentAssignmentKeys.all, 'list', classId] as const,
  detail: (examId: string) => [...studentAssignmentKeys.all, 'detail', examId] as const,
}
