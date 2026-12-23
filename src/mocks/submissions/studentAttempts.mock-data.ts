import type { StudentAttempt } from '@/features/submissions/types/attempt.types'
import type { StudentAttemptResponse, StudentQuestionResponse } from '@/features/submissions/types/studentAttemptApi.types'

const mcqTemplates = [
  {
    content: 'Câu 1: Cho hàm số bậc nhất y = 2x − 3. Giá trị của y khi x = 5 là:',
    choices: [
      { optionId: 'opt-1-1', content: 'y = 7', orderIndex: 0 },
      { optionId: 'opt-1-2', content: 'y = 10', orderIndex: 1 },
      { optionId: 'opt-1-3', content: 'y = 13', orderIndex: 2 },
      { optionId: 'opt-1-4', content: 'y = 17', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 2: Hàm số nào sau đây là hàm số bậc nhất?',
    choices: [
      { optionId: 'opt-2-1', content: 'y = 2x + 1', orderIndex: 0 },
      { optionId: 'opt-2-2', content: 'y = x²', orderIndex: 1 },
      { optionId: 'opt-2-3', content: 'y = 3', orderIndex: 2 },
      { optionId: 'opt-2-4', content: 'y = 1/x', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 3: Trong mặt phẳng tọa độ Oxy, hệ số góc của đường thẳng y = −3x + 2 bằng:',
    choices: [
      { optionId: 'opt-3-1', content: '2', orderIndex: 0 },
      { optionId: 'opt-3-2', content: '−3', orderIndex: 1 },
      { optionId: 'opt-3-3', content: '3', orderIndex: 2 },
      { optionId: 'opt-3-4', content: '−2', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 4: Đồ thị của hàm số y = ax + b (a ≠ 0) là hình dạng nào?',
    choices: [
      { optionId: 'opt-4-1', content: 'Một đường thẳng', orderIndex: 0 },
      { optionId: 'opt-4-2', content: 'Một đường tròn', orderIndex: 1 },
      { optionId: 'opt-4-3', content: 'Một đường parabol', orderIndex: 2 },
      { optionId: 'opt-4-4', content: 'Một đường elip', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 5: Trong không gian Oxyz, khoảng cách từ gốc tọa độ O đến mặt phẳng (P): 2x - y + 2z - 6 = 0 bằng:',
    choices: [
      { optionId: 'opt-5-1', content: '2', orderIndex: 0 },
      { optionId: 'opt-5-2', content: '3', orderIndex: 1 },
      { optionId: 'opt-5-3', content: '6', orderIndex: 2 },
      { optionId: 'opt-5-4', content: '1', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 6: Hàm số y = 4x − 1 đồng biến trên ℝ vì lý do nào?',
    choices: [
      { optionId: 'opt-6-1', content: 'Hệ số a = 4 > 0', orderIndex: 0 },
      { optionId: 'opt-6-2', content: 'Tung độ gốc b = -1 < 0', orderIndex: 1 },
      { optionId: 'opt-6-3', content: 'Hệ số a = 4 < 0', orderIndex: 2 },
      { optionId: 'opt-6-4', content: 'Tung độ gốc b = -1 > 0', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 7: Điểm nào sau đây thuộc đồ thị hàm số y = x + 2?',
    choices: [
      { optionId: 'opt-7-1', content: '(0; 2)', orderIndex: 0 },
      { optionId: 'opt-7-2', content: '(0; 0)', orderIndex: 1 },
      { optionId: 'opt-7-3', content: '(1; 1)', orderIndex: 2 },
      { optionId: 'opt-7-4', content: '(2; 1)', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 8: Tung độ gốc của đường thẳng y = 5x − 4 là:',
    choices: [
      { optionId: 'opt-8-1', content: '5', orderIndex: 0 },
      { optionId: 'opt-8-2', content: '−5', orderIndex: 1 },
      { optionId: 'opt-8-3', content: '4', orderIndex: 2 },
      { optionId: 'opt-8-4', content: '−4', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 9: Hai đường thẳng y = 2x + 1 và y = 2x − 3 có vị trí tương đối như thế nào?',
    choices: [
      { optionId: 'opt-9-1', content: 'Song song', orderIndex: 0 },
      { optionId: 'opt-9-2', content: 'Vuông góc', orderIndex: 1 },
      { optionId: 'opt-9-3', content: 'Trùng nhau', orderIndex: 2 },
      { optionId: 'opt-9-4', content: 'Cắt nhau', orderIndex: 3 },
    ],
  },
  {
    content: 'Câu 10: Nghiệm của phương trình 3x − 6 = 0 là:',
    choices: [
      { optionId: 'opt-10-1', content: 'x = 1', orderIndex: 0 },
      { optionId: 'opt-10-2', content: 'x = 2', orderIndex: 1 },
      { optionId: 'opt-10-3', content: 'x = 3', orderIndex: 2 },
      { optionId: 'opt-10-4', content: 'x = −2', orderIndex: 3 },
    ],
  },
]

export function getMockStudentAttemptResponse(attemptId = 'mock-attempt-1', examId = 'mock-exam-anti-cheat'): StudentAttemptResponse {
  const startedAt = new Date()
  const expiresAt = new Date(startedAt.getTime() + 10 * 60_000)

  const questions: StudentQuestionResponse[] = [
    // 10 MCQ questions
    ...mcqTemplates.map((item, index) => ({
      questionId: `q-${index + 1}`,
      orderIndex: index + 1,
      questionType: 'MULTIPLE_CHOICE',
      content: item.content,
      score: 1,
      choices: item.choices,
    })),
    // 1 ESSAY question (Câu 11)
    {
      questionId: 'q-11',
      orderIndex: 11,
      questionType: 'ESSAY',
      content: 'Câu 11 (Tự luận): Trình bày các bước chứng minh hai mặt phẳng vuông góc trong hình học không gian. Cho ví dụ minh họa cụ thể.',
      score: 2,
      choices: [],
    },
  ]

  return {
    attemptId,
    examId,
    examTitle: 'Bài kiểm tra Toán 9A (10 Trắc nghiệm & 1 Tự luận)',
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    durationMinutes: 10,
    status: 'InProgress',
    sessionStatus: 'ACTIVE',
    submitReason: null,
    violationCount: 0,
    questions,
    savedAnswers: [],
  }
}

export function createMockStudentAttempt(input: { attemptId: string; assignmentId: string; classId: string; durationMinutes: number }): StudentAttempt {
  const startedAt = new Date()
  return {
    attemptId: input.attemptId,
    assignmentId: input.assignmentId,
    classId: input.classId,
    startedAt: startedAt.toISOString(),
    expiresAt: new Date(startedAt.getTime() + input.durationMinutes * 60_000).toISOString(),
    status: 'in_progress',
    sessionStatus: 'ACTIVE',
    submitReason: null,
    violationCount: 0,
    answers: [],
    flaggedQuestionIds: [],
    currentQuestionIndex: 0,
  }
}
