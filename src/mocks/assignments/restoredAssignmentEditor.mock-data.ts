import type { AssignmentQuestionDraft } from '@/features/assignments/types/assignmentQuestion.types'

export interface MockAssignmentEditorData {
  assignmentId: string
  title: string
  className: string
  subjectName: string
  sessionLabel: string
  deadline: string
  durationMinutes: number
  questions: AssignmentQuestionDraft[]
}

export type MockRestoredAssignmentEditorData = MockAssignmentEditorData

export function createMockRestoredAssignmentEditor(assignmentId: string): MockRestoredAssignmentEditorData {
  return {
    assignmentId,
    title: 'Khảo sát và vẽ đồ thị hàm số',
    className: 'Toán 9A',
    subjectName: 'Toán',
    sessionLabel: 'Buổi T7 4 · 19:00 19/09/2026',
    deadline: '2026-09-20T04:00',
    durationMinutes: 60,
    questions: [
      {
        questionId: 'restored-q-1', type: 'MULTIPLE_CHOICE', selectionMode: 'SINGLE', orderIndex: 1, score: 1,
        content: 'Miền xác định của hàm số $y = \\sqrt{x - 1}$ là:', explanation: 'Điều kiện $x - 1 \\geq 0$.',
        options: [
          { optionId: '', clientKey: 'restored-q-1-a', label: 'A', content: '$(-\\infty; +\\infty)$', isCorrect: false, orderIndex: 1 },
          { optionId: '', clientKey: 'restored-q-1-b', label: 'B', content: '$[1; +\\infty)$', isCorrect: true, orderIndex: 2 },
          { optionId: '', clientKey: 'restored-q-1-c', label: 'C', content: '$(1; +\\infty)$', isCorrect: false, orderIndex: 3 },
          { optionId: '', clientKey: 'restored-q-1-d', label: 'D', content: '$[0; +\\infty)$', isCorrect: false, orderIndex: 4 },
        ],
        preservedMcqOptions: [], preservedMcqExplanation: 'Điều kiện $x - 1 \\geq 0$.', preservedEssayExplanation: '',
      },
      {
        questionId: 'restored-q-2', type: 'MULTIPLE_CHOICE', selectionMode: 'SINGLE', orderIndex: 2, score: 1,
        content: 'Phương trình $2x^2 - 5x + 2 = 0$ có nghiệm:', explanation: '',
        options: [
          { optionId: '', clientKey: 'restored-q-2-a', label: 'A', content: '$x = 2$', isCorrect: false, orderIndex: 1 },
          { optionId: '', clientKey: 'restored-q-2-b', label: 'B', content: '$x = \\frac{1}{2}$', isCorrect: false, orderIndex: 2 },
          { optionId: '', clientKey: 'restored-q-2-c', label: 'C', content: '$x = 2$ hoặc $x = \\frac{1}{2}$', isCorrect: true, orderIndex: 3 },
          { optionId: '', clientKey: 'restored-q-2-d', label: 'D', content: 'Vô nghiệm', isCorrect: false, orderIndex: 4 },
        ],
        preservedMcqOptions: [], preservedMcqExplanation: '', preservedEssayExplanation: '',
      },
      {
        questionId: 'restored-q-3', type: 'ESSAY', selectionMode: 'SINGLE', orderIndex: 3, score: 8,
        content: 'Khảo sát và vẽ đồ thị hàm số $y = x^3 - 3x$. Trình bày đạo hàm, cực trị và nhận xét đồ thị.', explanation: '', options: [], preservedMcqOptions: [], preservedMcqExplanation: '', preservedEssayExplanation: '',
      },
    ],
  }
}
