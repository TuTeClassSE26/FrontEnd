import type { Assignment } from '@/features/assignments/types/assignment.types'

export const assignmentMockGroups: readonly (readonly Assignment[])[] = [
  [
    { assignmentId: 'math-linear', classId: 'template-a', title: 'Bài tập chương 2: Hàm số bậc nhất', type: 'session', sessionNumber: 15, topic: 'Hàm số bậc nhất', deadline: '2026-09-05T21:00:00+07:00', durationMinutes: 45, questionCount: 20, totalScore: 10, createdAt: '2026-08-20T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-quadratic', classId: 'template-a', title: 'Trắc nghiệm chương 3', type: 'multiple_choice', sessionNumber: 16, topic: 'Hàm số bậc hai', deadline: '2026-09-08T21:00:00+07:00', durationMinutes: 30, questionCount: 20, totalScore: 10, createdAt: '2026-08-22T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-midterm', classId: 'template-a', title: 'Ôn tập giữa kỳ', type: 'essay', sessionNumber: 18, topic: 'Ôn tập', deadline: '2026-09-15T21:00:00+07:00', durationMinutes: 45, questionCount: 30, totalScore: 10, createdAt: '2026-08-24T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-quick-test', classId: 'template-a', title: 'Kiểm tra 15 phút - Hàm số bậc nhất', type: 'multiple_choice', sessionNumber: 17, topic: 'Ôn nhanh', deadline: '2026-09-11T08:00:00+07:00', durationMinutes: 15, questionCount: 10, totalScore: 10, createdAt: '2026-08-23T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-geometry', classId: 'template-a', title: 'Bài trắc nghiệm hình học', type: 'multiple_choice', sessionNumber: 19, topic: 'Hình học', deadline: '2026-09-18T21:00:00+07:00', durationMinutes: 40, questionCount: 25, totalScore: 10, createdAt: '2026-08-25T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-30-questions', classId: 'template-a', title: 'Bài kiểm tra tổng hợp (30 câu)', type: 'multiple_choice', sessionNumber: 20, topic: 'Tổng hợp 30 câu', deadline: '2026-09-20T21:00:00+07:00', durationMinutes: 60, questionCount: 30, totalScore: 10, createdAt: '2026-08-26T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'math-50-questions', classId: 'template-a', title: 'Đề thi thử THPT Quốc Gia (50 câu)', type: 'multiple_choice', sessionNumber: 21, topic: 'Đề thi 50 câu', deadline: '2026-09-25T21:00:00+07:00', durationMinutes: 90, questionCount: 50, totalScore: 10, createdAt: '2026-08-26T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'mock-exam-anti-cheat', classId: 'template-a', title: 'Bài kiểm tra 10 phút Toán 9A (10 Trắc nghiệm & 1 Tự luận)', type: 'multiple_choice', sessionNumber: 22, topic: 'Kiểm tra 10 phút', deadline: '2026-09-30T21:00:00+07:00', durationMinutes: 10, questionCount: 11, totalScore: 10, createdAt: '2026-09-11T08:00:00+07:00', publicationStatus: 'published' },
  ],
  [
    { assignmentId: 'language-reading', classId: 'template-b', title: 'Đọc hiểu văn bản tuần 4', type: 'session', sessionNumber: 8, topic: 'Đọc hiểu', deadline: '2026-09-06T20:00:00+07:00', durationMinutes: 35, questionCount: 12, totalScore: 10, createdAt: '2026-08-21T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'language-essay', classId: 'template-b', title: 'Viết đoạn văn nghị luận', type: 'essay', sessionNumber: 9, topic: 'Nghị luận xã hội', deadline: '2026-09-12T20:00:00+07:00', durationMinutes: 60, questionCount: 1, totalScore: 10, createdAt: '2026-08-24T08:00:00+07:00', publicationStatus: 'published' },
    { assignmentId: 'language-vocabulary', classId: 'template-b', title: 'Trắc nghiệm từ vựng', type: 'multiple_choice', sessionNumber: 10, topic: 'Từ vựng', deadline: '2026-09-16T20:00:00+07:00', durationMinutes: 20, questionCount: 15, totalScore: 10, createdAt: '2026-08-25T08:00:00+07:00', publicationStatus: 'published' },
  ],
]

export function getMockAssignments(groupIndex: number, classId: string): Assignment[] {
  const group = assignmentMockGroups[groupIndex % assignmentMockGroups.length] ?? []
  return group.map((assignment) => ({ ...assignment, classId }))
}
