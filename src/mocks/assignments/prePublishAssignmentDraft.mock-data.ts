import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'
import type { TeacherExamImportDraft } from '@/features/assignments/types/assignmentImport.types'
import type { AssignmentQuestionDraft, AssignmentQuestionDraftOption } from '@/features/assignments/types/assignmentQuestion.types'
import type { MockAssignmentEditorData } from './restoredAssignmentEditor.mock-data'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'

export const MOCK_PRE_PUBLISH_DRAFT_ID = 'mock-pre-publish-algebra-9'

const multipleChoicePrompts = [
  'Giá trị của $\\sqrt{81}$ là:', 'Nghiệm của phương trình $x^2 - 9 = 0$ là:', 'Rút gọn biểu thức $\\frac{x^2 - 4}{x - 2}$ với $x \\ne 2$:',
  'Hệ số góc của đường thẳng $y = 3x - 1$ là:', 'Điểm nào thuộc đồ thị $y = x^2$?', 'Điều kiện xác định của $\\frac{1}{x - 5}$ là:',
  'Phương trình $2x + 6 = 0$ có nghiệm:', 'Giá trị nhỏ nhất của $x^2 + 1$ là:', 'Tập nghiệm của $x - 4 > 0$ là:',
  'Nếu $a = 2$ và $b = 3$ thì $a^2 + b^2$ bằng:', 'Căn bậc hai số học của $49$ là:', 'Đồ thị $y = -x + 2$ cắt trục tung tại:',
  'Phân tích $x^2 - 5x + 6$ thành nhân tử:', 'Nghiệm của $x^2 = 16$ là:', 'Giá trị của $\\sin 30^\\circ$ là:',
  'Định luật Ohm được biểu diễn bởi công thức nào?', 'Đơn vị của điện trở là:', 'Công thức liên hệ lực, khối lượng và gia tốc là:',
  'Công thức của axit sulfuric là:', 'Hoàn thành phản ứng $\\ce{2 H2 + O2 ->}$:',
]

const essayPrompts = [
  'Giải phương trình $x^2 - 5x + 6 = 0$ và trình bày các bước làm.',
  'Khảo sát sự biến thiên của hàm số $y = x^2 - 4x + 3$.',
  'Vẽ đồ thị hàm số $y = -2x + 1$ và nêu giao điểm với hai trục tọa độ.',
  'Cho $U = 12\\,\\mathrm{V}$, $R = 6\\,\\Omega$. Tính cường độ dòng điện và công suất tiêu thụ.',
  'Viết phương trình phản ứng giữa $\\ce{H2SO4}$ và $\\ce{NaOH}$. Giải thích hệ số các chất.',
]

const choices = [
  ['$9$', '$-9$', '$81$', '$18$'], ['$x=3$ hoặc $x=-3$', '$x=9$', '$x=0$', '$x=1$'],
  ['$x+2$', '$x-2$', '$2$', '$x^2$'], ['$3$', '$-1$', '$1$', '$0$'],
  ['$(2;4)$', '$(2;2)$', '$(1;2)$', '$(0;1)$'], ['$x\\ne5$', '$x=5$', '$x>5$', '$x<0$'],
  ['$x=-3$', '$x=3$', '$x=-6$', '$x=0$'], ['$1$', '$0$', '$-1$', '$2$'],
  ['$x>4$', '$x<4$', '$x=4$', '$x>0$'], ['$13$', '$5$', '$25$', '$12$'],
  ['$7$', '$-7$', '$49$', '$14$'], ['$(0;2)$', '$(2;0)$', '$(0;-2)$', '$(1;0)$'],
  ['$(x-2)(x-3)$', '$(x+2)(x+3)$', '$(x-1)(x-6)$', '$(x-2)^2$'],
  ['$x=4$ hoặc $x=-4$', '$x=16$', '$x=8$', '$x=2$'], ['$\\frac12$', '$1$', '$0$', '$\\frac{\\sqrt3}2$'],
  ['$I=\\frac UR$', '$I=UR$', '$U=\\frac IR$', '$R=UI$'], ['$\\Omega$', '$\\mathrm{A}$', '$\\mathrm{V}$', '$\\mathrm{W}$'],
  ['$\\vec F=m\\vec a$', '$F=\\frac ma$', '$F=m+a$', '$F=a-m$'],
  ['$\\ce{H2SO4}$', '$\\ce{HCl}$', '$\\ce{HNO3}$', '$\\ce{H2CO3}$'],
  ['$\\ce{2 H2O}$', '$\\ce{H2O2}$', '$\\ce{2 OH}$', '$\\ce{H3O}$'],
]

function options(questionId: string, index: number): AssignmentQuestionDraftOption[] {
  const answers = choices[index]
  return answers.map((content, optionIndex) => ({
    optionId: '', clientKey: `${questionId}-${optionIndex}`, label: String.fromCharCode(65 + optionIndex), content,
    isCorrect: optionIndex === 0, orderIndex: optionIndex + 1,
  }))
}

function multipleChoiceQuestion(index: number): AssignmentQuestionDraft {
  const questionId = `mock-mcq-${index + 1}`
  const questionOptions = options(questionId, index)
  return {
    questionId, type: 'MULTIPLE_CHOICE', selectionMode: 'SINGLE', orderIndex: index + 1, score: index < 10 ? 0.2 : 0.3,
    content: multipleChoicePrompts[index], explanation: 'Lời giải mẫu để kiểm tra giao diện chỉnh sửa.',
    options: questionOptions, preservedMcqOptions: questionOptions, preservedMcqExplanation: 'Lời giải mẫu để kiểm tra giao diện chỉnh sửa.', preservedEssayExplanation: '',
  }
}

function essayQuestion(index: number): AssignmentQuestionDraft {
  return {
    questionId: `mock-essay-${index + 1}`, type: 'ESSAY', selectionMode: 'SINGLE', orderIndex: index + 21, score: 1,
    content: essayPrompts[index], explanation: '', options: [], preservedMcqOptions: [], preservedMcqExplanation: '', preservedEssayExplanation: '',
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

export function createMockPrePublishAssignmentReview(classId: string, className = 'Lớp đã chọn'): AssignmentReview {
  const editor = createMockPrePublishAssignmentEditor(classId, className)
  return {
    job: { jobId: MOCK_PRE_PUBLISH_DRAFT_ID, status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED', examName: editor.title, classId },
    className: editor.className,
    subjectName: editor.subjectName,
    subjectId: 'mock-subject-toan',
    gradeLevel: 'Lớp 9',
    sessionId: `${MOCK_PRE_PUBLISH_DRAFT_ID}-session`,
    durationMinutes: editor.durationMinutes,
    originalFileName: 'de-mock-on-tap-toan-9.pdf',
    previewPdfUrl: '/assets/mock-assignments/de-goc-25-cau.pdf',
    figureUrls: {},
    questions: editor.questions.map((question) => ({
      questionId: question.questionId,
      assignmentId: MOCK_PRE_PUBLISH_DRAFT_ID,
      type: question.type,
      selectionMode: question.selectionMode,
      content: question.content,
      contentFormat: 'markdown' as const,
      score: question.score,
      orderIndex: question.orderIndex,
      options: question.options.map(({ clientKey: _clientKey, ...option }, index) => ({ ...option, optionId: option.optionId || `${question.questionId}-option-${index + 1}` })),
      explanation: question.explanation,
      reviewIssues: [],
    })),
    reviewIssues: [],
    blocks: [],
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
