import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'
import type { TeacherExamImportDraft } from '@/features/assignments/types/assignmentImport.types'
import type { AssignmentQuestionDraft, AssignmentQuestionDraftOption } from '@/features/assignments/types/assignmentQuestion.types'
import type { MockAssignmentEditorData } from './restoredAssignmentEditor.mock-data'

export const MOCK_PRE_PUBLISH_DRAFT_ID = 'mock-pre-publish-algebra-9'

const multipleChoicePrompts = [
  'Giá trị của $\\sqrt{81}$ là:', 'Nghiệm của phương trình $x^2 - 9 = 0$ là:', 'Rút gọn biểu thức $\\frac{x^2 - 4}{x - 2}$ với $x \\ne 2$:',
  'Hệ số góc của đường thẳng $y = 3x - 1$ là:', 'Điểm nào thuộc đồ thị $y = x^2$?', 'Điều kiện xác định của $\\frac{1}{x - 5}$ là:',
  'Phương trình $2x + 6 = 0$ có nghiệm:', 'Giá trị nhỏ nhất của $x^2 + 1$ là:', 'Tập nghiệm của $x - 4 > 0$ là:',
  'Nếu $a = 2$ và $b = 3$ thì $a^2 + b^2$ bằng:', 'Căn bậc hai số học của $49$ là:', 'Đồ thị $y = -x + 2$ cắt trục tung tại:',
  'Phân tích $x^2 - 5x + 6$ thành nhân tử:', 'Nghiệm của $x^2 = 16$ là:', 'Giá trị của $\\sin 30^\\circ$ là:',
  'Biểu thức $\\left(x + 1\\right)^2$ bằng:', 'Với $x = -2$, giá trị $|x|$ là:', 'Đường thẳng $y = 2$ song song với:',
  'Tổng hai nghiệm của $x^2 - 7x + 10 = 0$ là:', 'Giá trị của $\\frac{3}{4} + \\frac{1}{4}$ là:',
]

const essayPrompts = [
  'Giải phương trình $x^2 - 5x + 6 = 0$ và trình bày các bước làm.',
  'Khảo sát sự biến thiên của hàm số $y = x^2 - 4x + 3$.',
  'Vẽ đồ thị hàm số $y = -2x + 1$ và nêu giao điểm với hai trục tọa độ.',
  'Chứng minh $\\frac{x^2 - 1}{x - 1} = x + 1$ với điều kiện xác định phù hợp.',
  'Một hình chữ nhật có chu vi 28 cm. Lập biểu thức diện tích theo chiều rộng và nêu điều kiện.',
]

function options(questionId: string, index: number): AssignmentQuestionDraftOption[] {
  const answers = ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D']
  return answers.map((content, optionIndex) => ({
    optionId: '', clientKey: `${questionId}-${optionIndex}`, label: String.fromCharCode(65 + optionIndex), content,
    isCorrect: optionIndex === index % 4, orderIndex: optionIndex + 1,
  }))
}

function multipleChoiceQuestion(index: number): AssignmentQuestionDraft {
  const questionId = `mock-mcq-${index + 1}`
  const questionOptions = options(questionId, index)
  return {
    questionId, type: 'MULTIPLE_CHOICE', selectionMode: 'SINGLE', orderIndex: index + 1, score: 0.25,
    content: multipleChoicePrompts[index], explanation: 'Lời giải mẫu để kiểm tra giao diện chỉnh sửa.',
    options: questionOptions, preservedMcqOptions: questionOptions, preservedMcqExplanation: 'Lời giải mẫu để kiểm tra giao diện chỉnh sửa.',
  }
}

function essayQuestion(index: number): AssignmentQuestionDraft {
  return {
    questionId: `mock-essay-${index + 1}`, type: 'ESSAY', selectionMode: 'SINGLE', orderIndex: index + 21, score: 1,
    content: essayPrompts[index], explanation: '', options: [], preservedMcqOptions: [], preservedMcqExplanation: '',
  }
}

export function createMockPrePublishAssignmentEditor(classId: string, className = 'Lớp đã chọn'): MockAssignmentEditorData {
  return {
    assignmentId: MOCK_PRE_PUBLISH_DRAFT_ID,
    title: 'Đề mock Ôn tập Toán 9 — Chưa xuất bản',
    className,
    subjectName: 'Toán',
    sessionLabel: 'Buổi học mock · 19:00 19/09/2026',
    deadline: '2026-09-20T04:00',
    durationMinutes: 60,
    questions: [...multipleChoicePrompts.map((_, index) => multipleChoiceQuestion(index)), ...essayPrompts.map((_, index) => essayQuestion(index))],
  }
}

export function createMockPrePublishDraft(classId: string, session: TeacherAssignmentSummary['session'] | null): TeacherExamImportDraft {
  const fallbackSession = {
    sessionId: `${MOCK_PRE_PUBLISH_DRAFT_ID}-session`,
    startDateTime: '2026-09-19T12:00:00.000Z',
    endDateTime: '2026-09-19T14:00:00.000Z',
    status: 'Scheduled',
    lesson: { lessonId: `${MOCK_PRE_PUBLISH_DRAFT_ID}-lesson`, lessonNumber: 1, title: 'Ôn tập đại số' },
  }
  const targetSession = session ?? fallbackSession
  return {
    jobId: MOCK_PRE_PUBLISH_DRAFT_ID,
    classId,
    sessionId: targetSession.sessionId,
    examName: 'Đề mock Ôn tập Toán 9 — Chưa xuất bản',
    status: 'ReviewRequired',
    createdAt: '2026-09-07T06:00:00.000Z',
    session: targetSession,
    mockEditorId: MOCK_PRE_PUBLISH_DRAFT_ID,
  }
}
