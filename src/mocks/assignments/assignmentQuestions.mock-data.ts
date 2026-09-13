import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'

const contents = [
  ['Cho hàm số bậc nhất y = 2x − 3. Giá trị của y khi x = 5 là:', ['y = 7', 'y = 10', 'y = 13', 'y = 17']],
  ['Hàm số nào sau đây là hàm số bậc nhất?', ['y = 2x + 1', 'y = x²', 'y = 3', 'y = 1/x']],
  [
    'Cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a, SA vuông góc với mặt phẳng đáy (ABCD) và SA = a√6. Tính góc giữa đường thẳng SC và mặt phẳng đáy (ABCD).',
    [
      'Góc giữa đường thẳng SC và mặt phẳng (ABCD) bằng 60° vì tan(φ) = SA / AC = a√6 / (a√2) = √3',
      'Góc giữa đường thẳng SC và mặt phẳng (ABCD) bằng 45° vì tan(φ) = SA / AC = 1',
      'Góc giữa đường thẳng SC và mặt phẳng (ABCD) bằng 30° vì tan(φ) = SA / AC = 1/√3',
      'Góc giữa đường thẳng SC và mặt phẳng (ABCD) bằng 90° vì SC vuông góc với mặt đáy',
    ],
  ],
  ['Đồ thị của hàm số y = ax + b là:', ['Một đường thẳng', 'Một đường tròn', 'Một parabol', 'Một đoạn thẳng']],
  [
    'Trong không gian Oxyz, cho hai mặt phẳng (P): 2x − y + 2z − 4 = 0 và (Q): 2x − y + 2z + 5 = 0. Khoảng cách giữa hai mặt phẳng song song (P) và (Q) bằng bao nhiêu?',
    [
      'Khoảng cách d((P), (Q)) = |5 - (-4)| / √(2² + (-1)² + 2²) = 9 / 3 = 3',
      'Khoảng cách d((P), (Q)) = |5 + 4| / √(2² + 1² + 2²) = 9 / 9 = 1',
      'Khoảng cách d((P), (Q)) = |5 - 4| / 3 = 1/3',
      'Khoảng cách d((P), (Q)) = 9 / √(4 + 1 + 4) = 9/5',
    ],
  ],
  ['Hệ số góc của đường thẳng y = −3x + 2 bằng:', ['2', '−3', '3', '−2']],
  ['Hàm số y = 4x − 1 đồng biến trên ℝ vì:', ['4 > 0', '−1 < 0', '4 < 0', '−1 > 0']],
  ['Điểm nào thuộc đồ thị y = x + 2?', ['(0; 2)', '(0; 0)', '(1; 1)', '(2; 1)']],
  ['Tung độ gốc của y = 5x − 4 là:', ['5', '−5', '4', '−4']],
  ['Hai đường thẳng y = 2x + 1 và y = 2x − 3:', ['Song song', 'Vuông góc', 'Trùng nhau', 'Cắt nhau tại trục Oy']],
] as const

export function getMockAssignmentQuestions(assignmentId: string): AssignmentQuestion[] {
  const questions: AssignmentQuestion[] = []

  // 10 Trắc nghiệm (MCQ)
  for (let i = 1; i <= 10; i++) {
    const templateIndex = (i - 1) % contents.length
    const [baseContent, baseAnswers] = contents[templateIndex]
    questions.push({
      questionId: `${assignmentId}-q${i}`,
      assignmentId,
      order: i,
      orderIndex: i,
      type: 'MULTIPLE_CHOICE',
      content: baseContent,
      options: baseAnswers.map((answer, optionIndex) => ({
        optionId: `${assignmentId}-q${i}-${optionIndex}`,
        label: String.fromCharCode(65 + optionIndex),
        content: answer,
      })),
    })
  }

  // 1 Tự luận (ESSAY) - Câu 11
  questions.push({
    questionId: `${assignmentId}-q11`,
    assignmentId,
    order: 11,
    orderIndex: 11,
    type: 'ESSAY',
    content: 'Câu 11 (Tự luận): Trình bày các bước chứng minh hai mặt phẳng vuông góc trong hình học không gian. Cho ví dụ minh họa chi tiết.',
    options: [],
  })

  return questions
}
