import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'
import type { ExamImportJob, ExamImportReview, ReviewQuestion } from '@/features/assignments/types/examImport.types'

interface MockExamJobRecord {
  job: ExamImportJob
  createdAt: number
  shouldFail: boolean
  review: ExamImportReview
}

const previewSvg = (page: number) => {
  const lines = Array.from({ length: 15 }, (_, index) => {
    const y = 145 + index * 48
    const width = index % 3 === 0 ? 640 : index % 3 === 1 ? 710 : 560
    return `<rect x="86" y="${y}" width="${width}" height="12" rx="6" fill="#d9e0e9"/>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1273" viewBox="0 0 900 1273"><rect width="900" height="1273" fill="#fff"/><text x="450" y="65" text-anchor="middle" font-family="Arial" font-size="24" font-weight="700" fill="#0b2f66">ĐỀ KIỂM TRA TOÁN 9</text><text x="450" y="100" text-anchor="middle" font-family="Arial" font-size="16" fill="#64748b">Trang ${page}</text>${lines}<rect x="86" y="${page === 1 ? 185 : 425}" width="720" height="170" rx="8" fill="none" stroke="#ff5c00" stroke-width="3" stroke-dasharray="10 8"/></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const initialQuestions = (): ReviewQuestion[] => [
  {
    questionId: 'question-1',
    type: 'MULTIPLE_CHOICE',
    content: 'Phương trình x² − 5x + 6 = 0 có nghiệm là:',
    score: 2,
    orderIndex: 1,
    confidence: 95,
    source: { pageNumber: 1, bbox: { x: 0.09, y: 0.14, width: 0.82, height: 0.19 } },
    options: [
      { optionId: 'q1-a', content: 'x = 1 và x = 6', isCorrect: false },
      { optionId: 'q1-b', content: 'x = 2 và x = 3', isCorrect: true },
      { optionId: 'q1-c', content: 'x = −2 và x = −3', isCorrect: false },
      { optionId: 'q1-d', content: 'Phương trình vô nghiệm', isCorrect: false },
    ],
  },
  {
    questionId: 'question-2',
    type: 'MULTIPLE_CHOICE',
    content: 'Phương trình x² − 4x + m = 0 có hai nghiệm phân biệt khi:',
    score: 2,
    orderIndex: 2,
    confidence: 89,
    source: { pageNumber: 1, bbox: { x: 0.09, y: 0.38, width: 0.82, height: 0.2 } },
    options: [
      { optionId: 'q2-a', content: 'm > 4', isCorrect: false },
      { optionId: 'q2-b', content: 'm < 4', isCorrect: true },
      { optionId: 'q2-c', content: 'm = 4', isCorrect: false },
      { optionId: 'q2-d', content: 'm ≥ 4', isCorrect: false },
    ],
  },
  {
    questionId: 'question-3',
    type: 'ESSAY',
    content: 'Giải hệ phương trình: 2x + y = 5 và x − y = 1.',
    score: 4,
    orderIndex: 3,
    confidence: 82,
    answerGuide: 'Cộng hai phương trình để tìm x, sau đó thế ngược lại tìm y.',
    source: { pageNumber: 2, bbox: { x: 0.09, y: 0.33, width: 0.82, height: 0.18 } },
    options: [],
  },
]

const assignmentsByClass = new Map<string, TeacherAssignmentSummary[]>()
export const mockExamJobs = new Map<string, MockExamJobRecord>()

function baseAssignments(classId: string): TeacherAssignmentSummary[] {
  return [
    {
      assignmentId: `${classId}-assignment-1`,
      classId,
      lessonId: `${classId}-lesson-15`,
      title: 'Bài tập ôn tập chương 2',
      assignmentType: 'PDF',
      isExam: false,
      deadline: new Date(Date.now() + 86_400_000).toISOString(),
      status: 'PUBLISHED',
      submittedCount: 18,
      totalStudentCount: 23,
      needsGradingCount: 8,
      lesson: { lessonId: `${classId}-lesson-15`, lessonNumber: 15, title: 'Hàm số bậc hai', startsAt: new Date().toISOString(), status: 'TAUGHT' },
    },
    {
      assignmentId: `${classId}-assignment-2`,
      classId,
      lessonId: null,
      title: 'Quiz tổng hợp HTML & CSS',
      assignmentType: 'QUIZ',
      isExam: true,
      deadline: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      status: 'PUBLISHED',
      submittedCount: 20,
      totalStudentCount: 23,
      needsGradingCount: 0,
      lesson: null,
    },
  ]
}

export function getMockAssignments(classId: string) {
  if (!assignmentsByClass.has(classId)) assignmentsByClass.set(classId, baseAssignments(classId))
  return assignmentsByClass.get(classId)!
}

export function createMockExamJob(input: { examName: string; classId: string; fileName: string; subjectName: string; gradeLevel: string }) {
  const jobId = `job-${crypto.randomUUID()}`
  const job: ExamImportJob = {
    jobId,
    status: 'QUEUED',
    progress: 10,
    currentStage: 'QUEUED',
    examName: input.examName,
    classId: input.classId,
  }
  const review: ExamImportReview = {
    job,
    className: 'Lớp đang chọn',
    subjectName: input.subjectName,
    gradeLevel: input.gradeLevel,
    originalFileName: input.fileName,
    previewPdfUrl: null,
    previewPages: [1, 2].map((pageNumber) => ({ pageNumber, imageUrl: previewSvg(pageNumber), width: 900, height: 1273 })),
    questions: initialQuestions(),
    reviewIssues: [{ issueId: 'issue-1', questionId: 'question-3', severity: 'WARNING', message: 'Độ tin cậy thấp, giáo viên nên kiểm tra lại công thức.' }],
  }
  mockExamJobs.set(jobId, { job, review, createdAt: Date.now(), shouldFail: input.examName.toLowerCase().includes('[fail]') })
  return job
}

export function refreshMockJob(record: MockExamJobRecord) {
  if (!['QUEUED', 'PROCESSING'].includes(record.job.status)) return record.job
  const elapsed = Date.now() - record.createdAt
  if (record.shouldFail && elapsed >= 4_000) {
    Object.assign(record.job, { status: 'FAILED', progress: 45, currentStage: 'EXTRACTION', errorCode: 'DOCUMENT_CORRUPT', errorMessage: 'Không thể đọc cấu trúc tài liệu.' })
  } else if (elapsed >= 10_000) {
    Object.assign(record.job, { status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED' })
  } else if (elapsed >= 8_000) {
    Object.assign(record.job, { status: 'PROCESSING', progress: 92, currentStage: 'VALIDATION' })
  } else if (elapsed >= 6_000) {
    Object.assign(record.job, { status: 'PROCESSING', progress: 75, currentStage: 'AI_PROCESSING' })
  } else if (elapsed >= 4_000) {
    Object.assign(record.job, { status: 'PROCESSING', progress: 55, currentStage: 'EXTRACTION' })
  } else if (elapsed >= 2_000) {
    Object.assign(record.job, { status: 'PROCESSING', progress: 30, currentStage: 'PREVIEW' })
  }
  record.review.job = record.job
  return record.job
}

export function publishMockAssignment(record: MockExamJobRecord) {
  const items = getMockAssignments(record.job.classId)
  const assignmentId = `assignment-${crypto.randomUUID()}`
  items.unshift({
    assignmentId,
    classId: record.job.classId,
    lessonId: null,
    title: record.job.examName,
    assignmentType: 'EXAM',
    isExam: true,
    deadline: null,
    status: 'PUBLISHED',
    submittedCount: 0,
    totalStudentCount: 23,
    needsGradingCount: 0,
    lesson: null,
  })
  return assignmentId
}

