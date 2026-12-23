import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { message } from 'antd'
import type { PropsWithChildren } from 'react'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentGradingContainer } from '@/features/grading'
import { createMockTeacherAssignmentGrading } from '@/mocks/assignments/teacherAssignmentGrading.mock-data'
import type { TeacherAssignmentGradingResponse } from '@/features/grading'

const getGrading = vi.fn()
const saveAttemptGrades = vi.fn()
const confirmQuestion = vi.fn()
const finalizeAttempt = vi.fn()
const publishGrades = vi.fn()
const evaluateQuestionAi = vi.fn()
const unpublish = vi.fn()
const confirmDialog = vi.hoisted(() => vi.fn())

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: {
    getGrading: (...args: unknown[]) => getGrading(...args),
    saveAttemptGrades: (...args: unknown[]) => saveAttemptGrades(...args),
    confirmQuestion: (...args: unknown[]) => confirmQuestion(...args),
    finalizeAttempt: (...args: unknown[]) => finalizeAttempt(...args),
    evaluateQuestionAi: (...args: unknown[]) => evaluateQuestionAi(...args),
    getAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 0, layers: [] })),
    saveAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 1, layers: [] })),
    getDocxPreview: vi.fn(),
    getAttachmentFile: vi.fn(async () => new Blob()),
  },
}))

vi.mock('@/features/grading/api/essayGrading.api', () => ({
  publishGradesApi: (...args: unknown[]) => publishGrades(...args),
  evaluateSingleQuestionApi: vi.fn(),
}))

vi.mock('@/features/assignments/api/assignments.api', () => ({
  assignmentsApi: {
    unpublish: (...args: unknown[]) => unpublish(...args),
  },
}))

vi.mock('@/shared/components/ConfirmDialog', () => ({
  confirmDialog: (...args: unknown[]) => confirmDialog(...args),
}))

vi.mock('pdfjs-dist', () => ({
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 3,
      getPage: async () => ({
        getViewport: ({ scale = 1 }: { scale?: number } = {}) => ({ width: 200 * scale, height: 280 * scale }),
        render: () => ({ promise: Promise.resolve() }),
      }),
      destroy: async () => undefined,
    }),
    destroy: async () => undefined,
  }),
  GlobalWorkerOptions: { workerSrc: '' },
}))

function renderGrading() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  const Wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={vi.fn()} />, { wrapper: Wrapper })
}

function toApi(data: ReturnType<typeof createMockTeacherAssignmentGrading>): TeacherAssignmentGradingResponse {
  return {
    assignmentId: data.assignmentId,
    classId: 'class-1',
    title: data.title,
    className: data.className,
    deadline: data.deadline,
    totalScore: data.totalScore,
    importJobId: 'job-1',
    questions: data.questions.map((question) => ({
      questionId: question.questionId,
      questionType: question.type === 'essay' ? 'ESSAY' : 'MCQ',
      content: question.content,
      score: question.score,
      options: (question.options ?? []).map((option, index) => ({
        optionId: option.label,
        label: option.label,
        content: option.content,
        isCorrect: option.label === question.correctOptionLabel,
        orderIndex: index + 1,
      })),
      correctOptionLabel: question.correctOptionLabel ?? null,
    })),
    students: data.students.map((student) => ({
      studentId: student.studentId,
      attemptId: student.studentId,
      name: student.name,
      status: student.status === 'graded' ? 'Graded' : student.status === 'late' ? 'Expired' : 'Submitted',
      submittedAt: '2026-09-19T21:00:00.000Z',
      generalComment: student.generalComment,
      finalScore: student.finalScore,
      subtotal: student.subtotal,
      mcqEarned: student.mcqEarned,
      mcqMax: student.mcqMax,
      essayEarned: student.essayEarned,
      essayMax: student.essayMax,
      pendingEssayCount: student.pendingEssayCount,
      version: student.version,
      answers: student.answers.map((answer) => ({
        questionId: answer.questionId,
        selectedOptionLabel: answer.selectedOptionLabel ?? null,
        answerText: answer.text ?? null,
        score: answer.score,
        comment: answer.comment,
        attachments: (answer.attachments ?? []).flatMap((attachment) => {
          if (attachment.kind === 'images') {
            return (attachment.imageUrls ?? []).map((url, index) => ({
              attachmentId: `${attachment.attachmentId}-${index}`,
              fileName: attachment.title,
              originalName: attachment.title,
              contentType: 'image/jpeg',
              kind: 'images',
              url,
              previewUrl: null,
              pageCount: 1,
            }))
          }
          return [{
            attachmentId: attachment.attachmentId,
            fileName: attachment.title,
            originalName: attachment.title,
            contentType: 'application/pdf',
            kind: 'pdf',
            url: attachment.pdfUrl || '',
            previewUrl: attachment.pdfUrl ?? null,
            pageCount: Math.max(attachment.pageCount, 1),
          }]
        }),
      })),
    })),
  }
}

// React's scheduler fires via setImmediate/MessageChannel. If a callback is still
// queued when vitest tears down jsdom, it throws "window is not defined" as an
// unhandled error. Drain several macrotasks so every queued task runs first.
async function drainScheduler(rounds = 3) {
  for (let i = 0; i < rounds; i += 1) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
    await new Promise<void>((resolve) => setImmediate(resolve))
  }
}

describe('AssignmentGradingContainer', () => {
  afterEach(async () => {
    cleanup()
    message.destroy()
    await drainScheduler()
  })

  afterAll(async () => {
    cleanup()
    message.destroy()
    await new Promise<void>((resolve) => setTimeout(resolve, 100))
    await drainScheduler(5)
  })

  beforeEach(() => {
    // These tests do not inspect toast content. Avoid a second, long-lived
    // React root from Ant Design's static message API during teardown.
    vi.spyOn(message, 'success').mockImplementation(() => undefined as never)
    vi.spyOn(message, 'warning').mockImplementation(() => undefined as never)
    vi.spyOn(message, 'error').mockImplementation(() => undefined as never)
    getGrading.mockReset()
    saveAttemptGrades.mockReset()
    confirmQuestion.mockReset().mockResolvedValue({})
    finalizeAttempt.mockReset().mockResolvedValue({})
    publishGrades.mockReset().mockResolvedValue({ publishedCount: 1 })
    evaluateQuestionAi.mockReset()
    unpublish.mockReset()
    confirmDialog.mockReset()
    confirmDialog.mockImplementation(async (options: { onConfirm?: () => unknown }) => {
      await options.onConfirm?.()
    })
    getGrading.mockResolvedValue(toApi(createMockTeacherAssignmentGrading('published-1')))
    saveAttemptGrades.mockResolvedValue({ attemptId: 'student-1', status: 'Graded', score: 3, totalScore: 10, pendingEssayCount: 0, subtotal: 3 })
    Element.prototype.scrollIntoView = vi.fn()
  })

  async function expandStudentAnswers() {
    const toggles = await screen.findAllByRole('button', { name: /Bài làm của học sinh/ })
    toggles.forEach((toggle) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') {
        fireEvent.click(toggle)
      }
    })
  }

  it('renders submitted files and grades the selected student in the current session', async () => {
    renderGrading()

    expect(await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
    await expandStudentAnswers()
    expect(screen.getAllByText('Ảnh bài làm từ điện thoại').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ảnh 1').length).toBeGreaterThan(0)
    expect(screen.getByText('Answerdocx.pdf')).toBeInTheDocument()
    expect(screen.getAllByText('0/1 điểm')).toHaveLength(2)
    fireEvent.click(screen.getByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' }))
    expect(screen.getAllByText('1/1 điểm')).toHaveLength(2)
    expect(screen.getAllByText('2.5/3 điểm').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' }))
    const refreshed = toApi(createMockTeacherAssignmentGrading('published-1'))
    refreshed.students[0].status = 'Graded'
    getGrading.mockResolvedValue(refreshed)
    document.querySelectorAll('.assignment-grading__score input').forEach(input => {
      fireEvent.change(input, { target: { value: '1' } })
    })
    await waitFor(() => expect(saveAttemptGrades).toHaveBeenCalled())
    fireEvent.click(screen.getByRole('button', { name: 'Học sinh sau' }))

    expect(screen.getByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
  }, 30_000)

  it('filters the list to students needing manual grading', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    fireEvent.click(screen.getByRole('button', { name: 'Cần chấm' }))
    expect(screen.queryByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' })).not.toBeInTheDocument()
    expect(screen.getByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
  })

  it('moves between students with the arrow keys but not while typing', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    const heading = () => document.querySelector('.assignment-grading__work h2')?.textContent
    expect(heading()).toBe('Nguyễn Minh Anh')
    expect(screen.getByText(/^1\/\d+ ·/)).toBeInTheDocument()

    fireEvent.keyDown(screen.getByPlaceholderText('Nhận xét cho học sinh...'), { key: 'ArrowRight' })
    expect(heading()).toBe('Nguyễn Minh Anh')

    fireEvent.keyDown(document.body, { key: 'ArrowRight', ctrlKey: true })
    expect(heading()).toBe('Nguyễn Minh Anh')

    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    await waitFor(() => expect(heading()).toBe('Trần Bảo Lan'))
    expect(screen.getByText(/^2\/\d+ ·/)).toBeInTheDocument()

    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    await waitFor(() => expect(heading()).toBe('Nguyễn Minh Anh'))
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(heading()).toBe('Nguyễn Minh Anh')
  }, 30_000)

  it('shows grading progress and a clear empty search result', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    const studentCount = document.querySelectorAll('.assignment-grading__student-list > button').length
    const progress = screen.getByRole('progressbar', { name: 'Tiến độ chấm bài' })
    expect(progress).toHaveAttribute('aria-valuemax', String(studentCount))
    const graded = Number(progress.getAttribute('aria-valuenow'))
    expect(graded).toBeGreaterThanOrEqual(0)
    expect(graded).toBeLessThan(studentCount)
    expect(within(progress).getByText(`${graded}/${studentCount}`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tất cả' }).querySelector('small')).toBeNull()
    expect(screen.getByText(/đã có điểm$/)).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Tìm học sinh...'), { target: { value: 'không có ai' } })
    expect(screen.getByText('Không tìm thấy học sinh phù hợp')).toBeInTheDocument()
  })

  it('marks the multiple-choice key on the option instead of a separate answer row', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    expect(screen.queryByText(/Đáp án đúng:/)).not.toBeInTheDocument()
    const keyTags = document.querySelectorAll('.assignment-grading__options .assignment-grading__key-tag')
    expect(keyTags).toHaveLength(2)
    keyTags.forEach((tag) => expect(tag.closest('.assignment-grading__options > div')).toHaveClass('is-key'))
    expect(screen.queryByRole('button', { name: 'Xem chi tiết vi phạm' })).not.toBeInTheDocument()
  })

  it('uses and saves AI scores by default, including zero, without an approval action', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers[2].aiSuggestedScore = 0.34
    payload.students[0].answers[3].aiSuggestedScore = 0
    getGrading.mockResolvedValue(payload)
    renderGrading()
    expect(await screen.findByText(/Điểm AI: 0.34\/3/)).toBeInTheDocument()
    expect(screen.getByText(/Điểm AI: 0\/3/)).toBeInTheDocument()
    expect((document.querySelector('.assignment-grading__score input') as HTMLInputElement).value).toBe('0.34')
    fireEvent.change(screen.getByPlaceholderText('Nhận xét cho học sinh...'), { target: { value: 'Nhận xét chung' } })
    await waitFor(() => expect(saveAttemptGrades).toHaveBeenCalled())
    const body = saveAttemptGrades.mock.calls[0][2]
    expect(body.questionGrades.find((answer: { questionId: string }) => answer.questionId === 'q-3').score).toBe(0.34)
    expect(body.questionGrades.find((answer: { questionId: string }) => answer.questionId === 'q-4').score).toBe(0)
    expect(confirmQuestion).not.toHaveBeenCalled()
    expect(finalizeAttempt).not.toHaveBeenCalled()
  })

  it('shows backend snake_case risk metadata and preserves empty review reasons', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers[2].aiFeedbackJson = JSON.stringify({ suggested_score: 0.34, review_status: 'HIGH_RISK_MANDATORY_REVIEW', teacher_review_reasons: ['Sai bước biến đổi'], feedback: 'Cần kiểm tra lời giải' })
    payload.students[0].answers[3].aiFeedbackJson = JSON.stringify({ suggested_score: 0, review_status: 'MEDIUM_RISK_REVIEW_RECOMMENDED', teacher_review_reasons: [] })
    getGrading.mockResolvedValue(payload)
    renderGrading()
    expect(await screen.findByRole('button', { name: 'Bắt buộc giáo viên duyệt' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Khuyến nghị giáo viên duyệt' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt buộc giáo viên duyệt' }))
    expect(screen.getByText('Sai bước biến đổi')).toBeInTheDocument()
  })

  it('fills AI feedback into the editable textarea without approval buttons', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers[2].aiSuggestedScore = 0
    payload.students[0].answers[2].aiFeedbackJson = JSON.stringify({ feedback: 'Lời giải chưa đúng', suggested_score: 0 })
    getGrading.mockResolvedValue(payload)
    renderGrading()
    await screen.findByText(/Điểm AI: 0\/3/)
    expect(confirmQuestion).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Duyệt điểm AI' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Xác nhận điểm giáo viên' })).not.toBeInTheDocument()
    expect((document.querySelector('.essay-grading-comment-input') as HTMLTextAreaElement).value).toBe('Lời giải chưa đúng')
    await waitFor(() => expect(saveAttemptGrades).toHaveBeenCalled())
    expect(finalizeAttempt).not.toHaveBeenCalled()
    expect(publishGrades).not.toHaveBeenCalled()
  })

  it('updates the current total from AI scores to two decimal places', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers[2].aiSuggestedScore = 2.77
    payload.students[0].answers[3].aiSuggestedScore = 2.8
    payload.students[0].answers[4].aiSuggestedScore = 0.5
    getGrading.mockResolvedValue(payload)
    renderGrading()
    await screen.findByText(/Điểm AI: 2.77\/3/)
    expect(document.querySelector('.assignment-grading__total')?.textContent).toBe('8.07/ 10 điểm')
  })

  it('saves single-question AI grading with the refreshed backend version and feedback', async () => {
    const initial = toApi(createMockTeacherAssignmentGrading('published-1'))
    const refreshed = toApi(createMockTeacherAssignmentGrading('published-1'))
    refreshed.students[0].version = 'after-ai-version'
    refreshed.students[0].answers[2] = { ...refreshed.students[0].answers[2], score: 2, comment: 'Nhận xét AI mới', aiSuggestedScore: 2, gradingStatus: 'UNGRADED', gradedBy: 'AI' }
    getGrading.mockResolvedValueOnce(initial).mockResolvedValue(refreshed)
    evaluateQuestionAi.mockResolvedValue({ suggestedScore: 2, maxPossibleScore: 3, reviewStatus: 'MEDIUM_RISK_REVIEW_RECOMMENDED', teacherReviewReasons: ['Nhận xét AI mới'], stepEvaluations: [] })
    renderGrading()
    fireEvent.click((await screen.findAllByRole('button', { name: /Chấm$/ }))[0])
    await waitFor(() => expect(saveAttemptGrades).toHaveBeenCalledWith('published-1', 'student-1', expect.objectContaining({
      expectedVersion: 'after-ai-version',
      questionGrades: [expect.objectContaining({ questionId: 'q-3', score: 2, comment: 'Nhận xét AI mới', gradingStatus: 'UNGRADED', gradedBy: 'AI' })],
    })))
    expect(evaluateQuestionAi).toHaveBeenCalledWith('student-1', 'q-3', 'published-1')
    await waitFor(() => expect((document.querySelector('.essay-grading-comment-input') as HTMLTextAreaElement).value).toBe('Nhận xét AI mới'))
    expect(confirmQuestion).not.toHaveBeenCalled()
    expect(publishGrades).not.toHaveBeenCalled()
  })

  it('autosaves a teacher edit over the default AI score and feedback', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers[2] = { ...payload.students[0].answers[2], score: 1, aiSuggestedScore: 1, comment: 'Nhận xét AI', gradingStatus: 'UNGRADED', gradedBy: 'AI' }
    getGrading.mockResolvedValue(payload)
    renderGrading()
    await screen.findByText(/Điểm AI: 1\/3/)
    fireEvent.change(document.querySelector('.assignment-grading__score input')!, { target: { value: '2' } })
    fireEvent.change(document.querySelector('.essay-grading-comment-input')!, { target: { value: 'Giáo viên chỉnh lại' } })
    expect(screen.getByText('Đang lưu…')).toBeInTheDocument()
    await waitFor(() => expect(saveAttemptGrades).toHaveBeenCalled())
    expect(await screen.findByText('Đã lưu')).toBeInTheDocument()
    expect(saveAttemptGrades.mock.calls[0][2].questionGrades.find((answer: { questionId: string }) => answer.questionId === 'q-3')).toMatchObject({ score: 2, comment: 'Giáo viên chỉnh lại', gradingStatus: 'UNGRADED', gradedBy: 'TEACHER_MANUAL' })
  })

  it('publishes default AI scores with a single backend call', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers.slice(2).forEach(answer => { answer.aiSuggestedScore = 1 })
    payload.students = [payload.students[0]]
    getGrading.mockResolvedValue(payload)
    renderGrading()
    fireEvent.click(await screen.findByRole('button', { name: 'Công bố điểm' }))
    await waitFor(() => expect(publishGrades).toHaveBeenCalledWith('published-1'))
    expect(confirmQuestion).not.toHaveBeenCalled()
    expect(finalizeAttempt).not.toHaveBeenCalled()
  })

  it('retains the selected student and exposes a publish failure', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students[0].answers.slice(2).forEach(answer => { answer.score = 1 })
    payload.students = [payload.students[0]]
    getGrading.mockResolvedValue(payload)
    publishGrades.mockRejectedValue(new Error('publish failed'))
    renderGrading()
    fireEvent.click(await screen.findByRole('button', { name: 'Công bố điểm' }))
    await waitFor(() => expect(message.error).toHaveBeenCalledWith('publish failed'))
    expect(document.querySelector('.assignment-grading__work h2')?.textContent).toBe('Nguyễn Minh Anh')
    expect(confirmQuestion).not.toHaveBeenCalled()
  })

  it('does not force overwrite after an autosave version conflict', async () => {
    saveAttemptGrades.mockRejectedValue({ response: { status: 409 } })
    renderGrading()
    await screen.findByPlaceholderText('Nhận xét cho học sinh...')
    fireEvent.change(screen.getByPlaceholderText('Nhận xét cho học sinh...'), { target: { value: 'Nhận xét mới' } })
    expect(await screen.findByText('Lưu thất bại')).toBeInTheDocument()
    expect(saveAttemptGrades).toHaveBeenCalledTimes(1)
    expect(saveAttemptGrades.mock.calls[0][2].expectedVersion).toBe('v-1')
  })

  it('blocks publishing while a submitted attempt is not fully graded', async () => {
    renderGrading()
    fireEvent.click(await screen.findByRole('button', { name: 'Công bố điểm' }))
    await waitFor(() => expect(message.error).toHaveBeenCalledWith(expect.stringContaining('chưa chấm xong')))
    expect(publishGrades).not.toHaveBeenCalled()
  })

  it('disables the publish button once every submitted attempt is published', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students.forEach(student => { student.gradesPublishedAt = '2026-11-23T10:00:00Z' })
    getGrading.mockResolvedValue(payload)
    renderGrading()
    const button = await screen.findByRole('button', { name: /Đã công bố điểm/ })
    expect(button).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Công bố điểm' })).not.toBeInTheDocument()
  })

  it('publishes through a separate explicit teacher action', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    payload.students.forEach(student => {
      student.status = 'Graded'
      student.answers.forEach(answer => { answer.score = answer.score ?? 1; answer.gradingStatus = 'TEACHER_CONFIRMED' })
    })
    getGrading.mockResolvedValue(payload)
    renderGrading()
    fireEvent.click(await screen.findByRole('button', { name: 'Công bố điểm' }))
    await waitFor(() => expect(publishGrades).toHaveBeenCalledWith('published-1'))
    expect(confirmDialog).toHaveBeenCalledWith(expect.objectContaining({ title: 'Công bố điểm' }))
    expect(confirmQuestion).not.toHaveBeenCalled()
    expect(finalizeAttempt).not.toHaveBeenCalled()
  })

  it('updates the essay subtotal in the score panel after a pending essay is scored', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    const panel = document.querySelector('.assignment-grading__score-panel') as HTMLElement
    expect(panel.textContent).toMatch(/Tự luận\s*—\/8/)
    fireEvent.change(document.querySelector('.assignment-grading__score input')!, { target: { value: '3' } })
    expect(panel.textContent).toMatch(/Tự luận\s*3\/8/)
    expect(panel.textContent).not.toMatch(/—\/8/)
  })

  it('opens the selected submission thumbnail with score controls', async () => {
    renderGrading()

    await expandStudentAnswers()
    fireEvent.click((await screen.findAllByText('Ảnh 1'))[0].closest('button')!)
    expect(screen.getByText('Điểm câu tự luận')).toBeInTheDocument()
    expect(screen.getByText('Lưu')).toBeInTheDocument()
    expect(screen.getAllByText('Ảnh bài làm từ điện thoại').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Vừa khung/ })).toHaveClass('is-active')
    expect(screen.getByRole('button', { name: /Tẩy/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Xóa ghi chú tài liệu/ })).toBeDisabled()
    expect(screen.queryByRole('button', { name: '2 trang' })).not.toBeInTheDocument()
  })

  it('shows every image of the essay in the annotation rail without closing the popup', async () => {
    renderGrading()

    await expandStudentAnswers()
    fireEvent.click((await screen.findAllByText('Ảnh 1'))[0].closest('button')!)
    const rail = document.querySelector('.submission-annotation aside')
    expect(rail).toBeTruthy()
    const thumbs = within(rail as HTMLElement)
    expect(thumbs.getByText('Ảnh 1')).toBeInTheDocument()
    expect(thumbs.getByText('Ảnh 2')).toBeInTheDocument()
    fireEvent.click(thumbs.getByText('Ảnh 2'))
    const pager = document.querySelector('.submission-annotation__footer .submission-annotation__pager') as HTMLElement
    expect(within(pager).getByText('Ảnh 2')).toBeInTheDocument()
    expect(rail?.querySelectorAll('button')[1]).toHaveClass('is-active')
    expect(screen.getByText('Điểm câu tự luận')).toBeInTheDocument()
  })

  it('opens a PDF with every page mounted and facing as a two-column grid', async () => {
    renderGrading()

    await expandStudentAnswers()
    fireEvent.click(await screen.findByRole('button', { name: 'Xem Answerdocx.pdf' }))
    await waitFor(() => expect(document.querySelectorAll('.submission-annotation__sheet').length).toBe(3))
    const workspace = within(document.querySelector('.submission-annotation') as HTMLElement)
    expect(document.querySelector('.submission-annotation__stage-content')).toHaveClass('is-stack')
    expect(workspace.getByRole('button', { name: '1 trang' })).toHaveClass('is-active')

    const zoomLabel = () => document.querySelector('.submission-annotation__tools b')?.textContent ?? ''
    const shrink = () => fireEvent.click(workspace.getByRole('button', { name: 'Thu nhỏ' }))
    const zoomOnOpen = zoomLabel()
    shrink()
    expect(zoomLabel()).not.toBe(zoomOnOpen)

    fireEvent.click(workspace.getByRole('button', { name: '2 trang' }))
    expect(workspace.getByRole('button', { name: '2 trang' })).toHaveClass('is-active')
    expect(document.querySelector('.submission-annotation__stage-content')).toHaveClass('is-facing')
    expect(document.querySelectorAll('.submission-annotation__sheet').length).toBe(3)
    expect(document.querySelector('.submission-annotation__footer .submission-annotation__pager')?.textContent).toMatch(/Trang 1/)
    const zoomInFacing = zoomLabel()
    shrink()
    expect(zoomLabel()).not.toBe(zoomInFacing)

    fireEvent.click(workspace.getByRole('button', { name: '1 trang' }))
    expect(workspace.getByRole('button', { name: '1 trang' })).toHaveClass('is-active')
    const zoomInSingle = zoomLabel()
    shrink()
    expect(zoomLabel()).not.toBe(zoomInSingle)
  }, 40_000)

  it('shows every PDF page even when the grading API reports pageCount 1', async () => {
    const payload = toApi(createMockTeacherAssignmentGrading('published-1'))
    for (const student of payload.students) {
      for (const answer of student.answers) {
        for (const file of answer.attachments) {
          if (file.kind === 'pdf') file.pageCount = 1
        }
      }
    }
    getGrading.mockResolvedValue(payload)
    renderGrading()

    await expandStudentAnswers()
    fireEvent.click(await screen.findByRole('button', { name: 'Xem Answerdocx.pdf' }))
    const rail = document.querySelector('.submission-annotation aside') as HTMLElement
    await waitFor(() => {
      expect(rail.textContent).toContain('Trang 3')
    })
    await waitFor(() => expect(document.querySelectorAll('.submission-annotation__sheet').length).toBe(3))
    expect(within(rail).getByText('Trang 1')).toBeInTheDocument()
    expect(within(rail).getByText('Trang 2')).toBeInTheDocument()
    fireEvent.click(within(rail).getByText('Trang 2'))
    expect(document.querySelector('.submission-annotation__footer .submission-annotation__pager')?.textContent).toMatch(/Trang 2/)
    expect(screen.getByRole('button', { name: '2 trang' })).toBeInTheDocument()
  })

  it('places a note on a PDF page and keeps the close confirm above the workspace', async () => {
    renderGrading()

    await expandStudentAnswers()
    fireEvent.click(await screen.findByRole('button', { name: 'Xem Answerdocx.pdf' }))
    await waitFor(() => expect(document.querySelectorAll('.submission-annotation__sheet').length).toBe(3))
    const workspace = within(document.querySelector('.submission-annotation') as HTMLElement)
    fireEvent.click(workspace.getByRole('button', { name: 'Ghi chú' }))
    fireEvent.pointerDown(document.querySelector('.submission-annotation__sheet .submission-annotation__canvas') as HTMLElement, { button: 0, clientX: 40, clientY: 40 })
    expect(workspace.getByPlaceholderText('Nhập ghi chú cho bài làm...')).toBeInTheDocument()

    const scoreInput = document.querySelector('.submission-annotation__footer .ant-input-number-input') as HTMLInputElement
    fireEvent.change(scoreInput, { target: { value: '2' } })
    fireEvent.click(workspace.getByRole('button', { name: 'Đóng' }))
    expect(await screen.findByText('Lưu thay đổi trước khi đóng?')).toBeInTheDocument()
    const confirmWrap = [...document.querySelectorAll('.ant-modal-wrap')].find(node => node.textContent?.includes('Lưu thay đổi trước khi đóng?')) as HTMLElement
    expect(Number.parseInt(confirmWrap.style.zIndex || '0', 10)).toBeGreaterThanOrEqual(2200)
  })

  it('has no settings menu in the grading header', async () => {
    renderGrading()

    await screen.findByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })
    expect(screen.queryByRole('button', { name: 'Cài đặt bài tập' })).not.toBeInTheDocument()
    expect(screen.queryByText('Chỉnh sửa lại đề')).not.toBeInTheDocument()
  })

  it('shows the published exam in the middle column when nobody has submitted', async () => {
    const empty = toApi(createMockTeacherAssignmentGrading('published-1'))
    empty.students = []
    getGrading.mockResolvedValue(empty)
    renderGrading()

    expect(await screen.findByText('Chưa có bài nộp')).toBeInTheDocument()
    expect(screen.getByText('Chưa có bài làm để chấm')).toBeInTheDocument()
    expect(screen.getByText('Câu 1')).toBeInTheDocument()
    expect(screen.getByText('Câu 3')).toBeInTheDocument()
    expect(screen.getAllByText(/Đáp án đúng/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Học sinh sau' })).toBeDisabled()
  })
})
