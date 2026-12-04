export interface StudentQuizQuestion {
  id: string
  level: 'Nhận biết' | 'Thông hiểu' | 'Vận dụng' | 'Vận dụng cao'
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

/**
 * A reward the system can really grant: XP, or one of the student's personal badges (achievements).
 * Rewards sit at fixed streaks of correct answers (5, 10, 15, 20) and are granted once per student, not once per attempt.
 */
export interface StudentQuizRewardStep {
  id: string
  /** Correct answers in a row that earn it; every one of them is also a flame in the quiz. */
  streak: number
  label: string
  xp?: number
  /** Id of the achievement badge to unlock, see `achievements` in the learning-path state. */
  achievementId?: string
}

export interface StudentQuizExercise {
  title: string
  subjectLabel: string
  topicTitle: string
  initialSeconds: number
  /** Streak lengths that unlock a reward. */
  rewardSteps: StudentQuizRewardStep[]
  questions: StudentQuizQuestion[]
}

export const studentQuizExercise: StudentQuizExercise = {
  title: 'Quiz battle',
  subjectLabel: 'Toán 9A',
  topicTitle: 'Hằng đẳng thức',
  initialSeconds: 1098,
  rewardSteps: [
    { id: 'quiz-reward-5', streak: 5, label: '+50 XP', xp: 50 },
    { id: 'quiz-reward-10', streak: 10, label: '+100 XP', xp: 100 },
    { id: 'quiz-reward-15', streak: 15, label: '+150 XP', xp: 150 },
    { id: 'quiz-reward-20', streak: 20, label: '+1 Huy hiệu', achievementId: 'ach-2' },
  ],
  questions: [
    {
      id: 'q1',
      level: 'Nhận biết',
      prompt: 'Khai triển hằng đẳng thức (a + b)² ta được:',
      options: ['a² + b²', 'a² + 2ab + b²', 'a² – 2ab + b²', 'a² + ab + b²'],
      correctIndex: 1,
      explanation: 'Bình phương một tổng: (a + b)² = a² + 2ab + b².',
    },
    {
      id: 'q2',
      level: 'Nhận biết',
      prompt: 'Hiệu hai bình phương a² – b² bằng:',
      options: ['(a – b)²', '(a + b)²', '(a – b)(a + b)', '(a – b)(a² + ab + b²)'],
      correctIndex: 2,
      explanation: 'a² – b² = (a – b)(a + b).',
    },
    {
      id: 'q3',
      level: 'Thông hiểu',
      prompt: 'Giá trị của biểu thức 101² – 99² là:',
      options: ['200', '400', '2', '19 800'],
      correctIndex: 1,
      explanation: '101² – 99² = (101 – 99)(101 + 99) = 2 · 200 = 400.',
    },
    {
      id: 'q4',
      level: 'Thông hiểu',
      prompt: 'Biểu thức x² – 6x + 9 viết gọn thành:',
      options: ['(x + 3)²', '(x – 3)²', '(x – 9)²', 'x(x – 6) + 9'],
      correctIndex: 1,
      explanation: 'x² – 2·x·3 + 3² = (x – 3)².',
    },
    {
      id: 'q5',
      level: 'Thông hiểu',
      prompt: 'Khai triển (a – b)³ ta được:',
      options: ['a³ – 3a²b + 3ab² – b³', 'a³ – b³', 'a³ + 3a²b + 3ab² + b³', 'a³ – 3ab + b³'],
      correctIndex: 0,
      explanation: '(a – b)³ = a³ – 3a²b + 3ab² – b³.',
    },
    {
      id: 'q6',
      level: 'Vận dụng',
      prompt: 'Biết x + y = 5 và xy = 6. Giá trị của x² + y² là:',
      options: ['13', '25', '11', '37'],
      correctIndex: 0,
      explanation: 'x² + y² = (x + y)² – 2xy = 25 – 12 = 13.',
    },
    {
      id: 'q7',
      level: 'Vận dụng',
      prompt: 'Phân tích đa thức 8x³ + 1 thành nhân tử:',
      options: [
        '(2x + 1)(4x² – 2x + 1)',
        '(2x – 1)(4x² + 2x + 1)',
        '(2x + 1)³',
        '(8x + 1)(x² – x + 1)',
      ],
      correctIndex: 0,
      explanation: 'a³ + b³ = (a + b)(a² – ab + b²) với a = 2x, b = 1.',
    },
    {
      id: 'q8',
      level: 'Vận dụng',
      prompt: 'Giá trị nhỏ nhất của biểu thức A = x² – 4x + 7 là:',
      options: ['7', '3', '4', '0'],
      correctIndex: 1,
      explanation: 'A = (x – 2)² + 3 ≥ 3, đạt được khi x = 2.',
    },
  ],
}
