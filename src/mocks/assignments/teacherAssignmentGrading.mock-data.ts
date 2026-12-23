import type { AssignmentGradingMockData, AssignmentGradingStudent } from '@/features/assignments/types/assignmentGrading.types'
import type { SubmissionAttachment } from '@/features/grading'

// Kept as a fixture generator for manual mock variations.
const _worksheetImage = (heading: string, line: string) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620">
  <rect width="900" height="620" fill="#f4ead7"/><rect x="70" y="42" width="760" height="536" rx="8" fill="#fffdf7" stroke="#d8c9ad" stroke-width="3"/>
  <text x="120" y="120" font-family="Arial" font-size="30" font-weight="700" fill="#173b65">${heading}</text>
  <path d="M120 160 H760 M120 225 H740 M120 290 H775 M120 355 H700 M120 420 H760" stroke="#6792bd" stroke-width="3" opacity=".7"/>
  <text x="132" y="215" font-family="cursive" font-size="28" fill="#1f4f87">${line}</text>
  <text x="132" y="280" font-family="cursive" font-size="27" fill="#1f4f87">y' = 3x² − 3</text>
  <path d="M210 465 C315 330 405 555 520 448 S700 340 760 490" fill="none" stroke="#c7564a" stroke-width="6"/>
  <path d="M175 530 H770 M470 500 V210" stroke="#444" stroke-width="3"/>
</svg>`)}`

const questions = [
  {
    questionId: 'q-1', type: 'multiple_choice' as const, score: 1,
    content: 'Miền xác định của hàm số $y = \\sqrt{x - 1}$ là:',
    options: [{ label: 'A', content: '$(-\\infty; +\\infty)$' }, { label: 'B', content: '$[1; +\\infty)$' }, { label: 'C', content: '$(1; +\\infty)$' }, { label: 'D', content: '$[0; +\\infty)$' }],
    correctOptionLabel: 'B',
  },
  {
    questionId: 'q-2', type: 'multiple_choice' as const, score: 1,
    content: 'Phương trình $2x^2 - 5x + 2 = 0$ có nghiệm:',
    options: [{ label: 'A', content: '$x = 2$' }, { label: 'B', content: '$x = \\frac{1}{2}$' }, { label: 'C', content: '$x = 2$ hoặc $x = \\frac{1}{2}$' }, { label: 'D', content: 'Vô nghiệm' }],
    correctOptionLabel: 'C',
  },
  { questionId: 'q-3', type: 'essay' as const, score: 3, content: 'Câu tự luận 1: Trình bày lời giải trên giấy và gửi các ảnh chụp bài làm.' },
  { questionId: 'q-4', type: 'essay' as const, score: 3, content: 'Câu tự luận 2: Em nộp file DOCX có các ảnh chụp lời giải. Giáo viên xem từng ảnh và ghi chú trực tiếp.' },
  { questionId: 'q-5', type: 'essay' as const, score: 2, content: 'Câu tự luận 3: Em nộp bài giải nhiều trang dưới dạng PDF.' },
]

const phonePhotos: SubmissionAttachment = { attachmentId: 'phone-photos', kind: 'images', title: 'Ảnh bài làm từ điện thoại', description: '3 ảnh gốc, không nén lại', imageUrls: ['/assets/mock-grading/answer-1.jpg', '/assets/mock-grading/answer-2.jfif', '/assets/mock-grading/answer-3.jfif'], pageCount: 3 }
const docxPhotos: SubmissionAttachment = { attachmentId: 'docx-mixed-preview', kind: 'docx_preview', title: 'Answerdocx_Toan_Ly_Hoa.docx', description: 'Văn bản · bảng số liệu · công thức Toán, Lý, Hóa · ảnh gốc', pageCount: 0 }
const pdfSubmission: SubmissionAttachment = { attachmentId: 'pdf-submission', kind: 'pdf', title: 'Answerdocx.pdf', description: 'Bài làm PDF gồm 3 trang', pdfUrl: '/assets/mock-grading/answerdocx.pdf', pageCount: 3 }

const names = [
  ['Nguyễn Minh Anh', 'NA', '#6c8cff'], ['Trần Bảo Lan', 'TL', '#e85d75'], ['Phạm Khánh Linh', 'PL', '#2f8f6b'], ['Lê Hoàng Nam', 'LN', '#7d5fd1'], ['Võ Thị Mai', 'VM', '#d98a2b'],
  ['Đặng Quốc Huy', 'DH', '#3b82f6'], ['Bùi Thu Hà', 'BH', '#ec4899'], ['Ngô Văn Phúc', 'NP', '#14b8a6'], ['Hoàng Thị Trang', 'HT', '#f97316'], ['Đỗ Minh Tuấn', 'DT', '#6366f1'],
] as const

const essayTexts = [
  'Tập xác định $D = \\mathbb{R}$. Ta có $y\' = 3x^2 - 3 = 3(x^2 - 1)$. Suy ra các điểm cực trị tại $x = -1$ và $x = 1$.',
  'Em tính được đạo hàm $y\' = 3x^2 - 3$, hàm đồng biến trên $(-\\infty; -1)$ và $(1; +\\infty)$.',
  'Hàm số có cực đại tại $(-1; 2)$ và cực tiểu tại $(1; -2)$. Em gửi thêm ảnh bảng biến thiên.',
]

function studentAt(index: number): AssignmentGradingStudent {
  const [name, initials, color] = names[index]
  const status = index === 3 ? 'late' : index % 3 === 1 ? 'graded' : 'needs_grading'
  const essayScore = status === 'graded' ? [2, 2.5, 2][index % 3] : null
  return {
    studentId: `student-${index + 1}`,
    name,
    initials,
    color,
    submittedAt: `19/09/2026 · ${19 + (index % 3)}:${String(10 + index * 3).padStart(2, '0')}`,
    status,
    generalComment: status === 'graded' ? 'Em đã hoàn thành tốt phần trắc nghiệm.' : '',
    answers: [
      { questionId: 'q-1', selectedOptionLabel: index % 4 === 0 ? 'A' : 'B', score: index % 4 === 0 ? 0 : 1, comment: '' },
      { questionId: 'q-2', selectedOptionLabel: index % 5 === 0 ? 'B' : 'C', score: index % 5 === 0 ? 0 : 1, comment: '' },
      { questionId: 'q-3', text: essayTexts[index % essayTexts.length], attachments: index === 0 ? [phonePhotos] : [], score: essayScore, comment: status === 'graded' ? 'Trình bày rõ, cần hoàn thiện đồ thị.' : '' },
      { questionId: 'q-4', text: 'Em đã chèn ba ảnh lời giải vào file DOCX để nộp bài.', attachments: index === 0 ? [docxPhotos] : [], score: status === 'graded' ? 2.5 : null, comment: '' },
      { questionId: 'q-5', text: 'Em gửi bài giải gồm ba trang PDF.', attachments: index === 0 ? [pdfSubmission] : [], score: status === 'graded' ? 1.5 : null, comment: '' },
    ],
    finalScore: status === 'graded' ? 7 : null,
    subtotal: status === 'graded' ? 7 : 2,
    mcqEarned: 2,
    mcqMax: 2,
    essayEarned: status === 'graded' ? 5 : 0,
    essayMax: 8,
    pendingEssayCount: status === 'graded' ? 0 : 3,
    version: `v-${index + 1}`,
  }
}

export function createMockTeacherAssignmentGrading(assignmentId: string): AssignmentGradingMockData {
  return {
    assignmentId,
    title: 'Khảo sát và vẽ đồ thị hàm số',
    className: 'Toán 9A',
    deadline: '2026-09-19T21:00:00.000Z',
    totalScore: 10,
    questions,
    students: names.map((_, index) => studentAt(index)),
  }
}
