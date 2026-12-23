import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { message } from 'antd'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionDetailMainPanel } from '@/features/schedules/components/session-detail/SessionDetailMainPanel'
import type { SessionDetailViewModel } from '@/features/schedules/types/sessionDetail.types'
import type { SessionCommentDto, SessionCommentListDto } from '@/features/schedules/types/sessionComment.types'

const api = vi.hoisted(() => ({
  getSessionComments: vi.fn(),
  createSessionComment: vi.fn(),
  updateSessionComment: vi.fn(),
  deleteSessionComment: vi.fn(),
  updateSessionLesson: vi.fn(),
}))

vi.mock('@/features/schedules/api/schedules.api', () => ({ schedulesApi: api }))

const viewModel: SessionDetailViewModel = {
  className: 'Toán 9A',
  sessionLabel: null,
  title: 'Chi tiết buổi học',
  lessonTitle: '',
  subjectLabel: 'Môn học: Toán',
  scheduleDateLabel: 'Thứ Bảy, 10/10/2026',
  scheduleTimeLabel: '16:00 – 17:30',
  formatLabel: 'Hình thức: Offline',
  formatDetail: 'Phòng A',
  formatDetailLink: null,
  formatMeetingLink: null,
  isOnline: false,
  description: null,
  teacherNote: null,
  showTeacherNote: false,
  isCancelled: false,
  cancellationReason: null,
  hasPattern: false,
}

function comment(overrides: Partial<SessionCommentDto>): SessionCommentDto {
  return {
    commentId: 'c',
    parentCommentId: null,
    content: '',
    author: { userId: 'u', fullName: 'Người dùng', avatarUrl: null, role: 'Student' },
    createdAt: '2026-10-10T09:00:00Z',
    updatedAt: null,
    isEdited: false,
    canEdit: false,
    canDelete: false,
    replies: [],
    ...overrides,
  }
}

const thread: SessionCommentListDto = {
  canComment: true,
  cannotCommentReason: null,
  comments: [
    comment({
      commentId: 'root',
      content: 'Các em xem lại bài 2',
      author: { userId: 't', fullName: 'Nguyễn Lan', avatarUrl: null, role: 'Teacher' },
      replies: [
        comment({ commentId: 'mine', parentCommentId: 'root', content: 'Em đã xem', canEdit: true, canDelete: true, isEdited: true }),
        comment({ commentId: 'other', parentCommentId: 'root', content: 'Bạn khác trả lời' }),
      ],
    }),
  ],
}

function renderPanel(isTeacher: boolean, model: SessionDetailViewModel = viewModel) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SessionDetailMainPanel viewModel={model} sessionId="session-1" isTeacher={isTeacher} />
    </QueryClientProvider>,
  )
}

describe('session lesson content and comments', () => {
  beforeEach(() => {
    Object.values(api).forEach(fn => fn.mockReset())
    api.getSessionComments.mockResolvedValue(thread)
    api.createSessionComment.mockResolvedValue(comment({ commentId: 'new' }))
    api.updateSessionLesson.mockResolvedValue({ lessonId: 'l', title: 'x' })
  })

  // Saving shows antd's static `message` toast, which lives in its own React root that
  // cleanup() does not unmount. Its 3s auto-close would otherwise update React after the
  // file finished; if jsdom is already torn down, React throws "window is not defined".
  afterEach(async () => {
    message.destroy()
    await waitFor(() => expect(document.querySelector('.ant-message-notice')).toBeNull())
  })

  it('hides the edit button from students and shows permissions per comment', async () => {
    renderPanel(false)

    expect(screen.queryByRole('button', { name: 'Sửa thông tin buổi học' })).not.toBeInTheDocument()
    expect(screen.getByText('Chưa có nội dung.')).toBeInTheDocument()
    expect(await screen.findByText('Các em xem lại bài 2')).toBeInTheDocument()
    expect(screen.getByText('Giáo viên')).toBeInTheDocument()

    const mine = screen.getByText('Em đã xem').closest('.sd-comment') as HTMLElement
    expect(within(mine).getByRole('button', { name: 'Sửa' })).toBeInTheDocument()
    expect(within(mine).getByRole('button', { name: 'Xóa' })).toBeInTheDocument()
    expect(within(mine).getByText('(đã sửa)')).toBeInTheDocument()
    const other = screen.getByText('Bạn khác trả lời').closest('.sd-comment') as HTMLElement
    expect(within(other).queryByRole('button', { name: 'Sửa' })).not.toBeInTheDocument()
    expect(within(other).queryByRole('button', { name: 'Xóa' })).not.toBeInTheDocument()
  })

  it('lets the teacher edit the session title, content and private note', async () => {
    renderPanel(true, { ...viewModel, lessonTitle: 'Bài cũ', description: 'Nội dung cũ' })

    fireEvent.click(screen.getByRole('button', { name: 'Sửa thông tin buổi học' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Tên buổi học')).toHaveValue('Bài cũ')
    fireEvent.change(within(dialog).getByLabelText('Tên buổi học'), { target: { value: '  Phương trình bậc hai ' } })
    expect(await within(dialog).findByRole('textbox', { name: 'Nội dung buổi học' })).toHaveTextContent('Nội dung cũ')
    expect(within(dialog).getByRole('textbox', { name: 'Ghi chú giáo viên' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Mở bàn phím công thức cho Nội dung buổi học' })).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }))

    await waitFor(() => expect(api.updateSessionLesson).toHaveBeenCalledWith('session-1', {
      title: 'Phương trình bậc hai',
      contentSummary: 'Nội dung cũ',
      teacherNote: null,
    }))
    expect(await screen.findByText('Đã lưu thông tin buổi học.')).toBeInTheDocument()
  })

  it('turns pasted formulas into formula nodes in the lesson editor', async () => {
    renderPanel(true)

    fireEvent.click(screen.getByRole('button', { name: 'Sửa thông tin buổi học' }))
    const dialog = await screen.findByRole('dialog')
    const editor = await within(dialog).findByRole('textbox', { name: 'Nội dung buổi học' })
    const paste = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(paste, 'clipboardData', {
      value: { getData: (type: string) => (type === 'text/plain' ? 'Giải $x^2-5x+6=0$' : ''), types: ['text/plain'] },
    })
    editor.focus()
    editor.dispatchEvent(paste)

    await waitFor(() => expect(editor.querySelector('.assignment-prose-formula')).not.toBeNull())
    expect(editor.querySelector('.assignment-prose-formula')).toHaveAttribute('data-latex', 'x^2-5x+6=0')
  })

  it('renders formulas in the lesson content for students', async () => {
    const { container } = renderPanel(false, { ...viewModel, description: 'Ôn tập $\\frac{a}{b}$' })

    await waitFor(() => expect(container.querySelector('.sd-desc-box mjx-container, .sd-desc-box .math-inline')).not.toBeNull())
    expect(screen.getByText(/Ôn tập/)).toBeInTheDocument()
  })

  it('edits formatted content with a toolbar and keeps the formatting when saved', async () => {
    const formatted = 'Ôn <strong>định lý</strong> và <em>hệ quả</em>\n\n- Bài 1\n- <span style="background-color: #fef08a">Bài 2</span>'
    renderPanel(true, { ...viewModel, lessonTitle: 'Bài cũ', description: formatted })

    fireEvent.click(screen.getByRole('button', { name: 'Sửa thông tin buổi học' }))
    const dialog = await screen.findByRole('dialog')
    const editor = await within(dialog).findByRole('textbox', { name: 'Nội dung buổi học' })
    const toolbar = within(dialog).getByRole('toolbar', { name: 'Định dạng Nội dung buổi học' })
    for (const name of ['In đậm', 'In nghiêng', 'Gạch chân', 'Gạch ngang', 'Tô nền chữ', 'Danh sách chấm', 'Danh sách số', 'Xóa định dạng', 'Hoàn tác']) {
      expect(within(toolbar).getByRole('button', { name })).toBeInTheDocument()
    }
    expect(within(dialog).getByRole('toolbar', { name: 'Định dạng Ghi chú giáo viên' })).toBeInTheDocument()
    await waitFor(() => expect(editor.querySelector('strong')).toHaveTextContent('định lý'))
    expect(editor.querySelector('em')).toHaveTextContent('hệ quả')
    expect(editor.querySelectorAll('li')).toHaveLength(2)
    expect(editor.querySelector('mark')).toHaveTextContent('Bài 2')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }))

    await waitFor(() => expect(api.updateSessionLesson).toHaveBeenCalledWith('session-1', {
      title: 'Bài cũ',
      contentSummary: formatted,
      teacherNote: null,
    }))
    expect(await screen.findByText('Đã lưu thông tin buổi học.')).toBeInTheDocument()
  })

  it('renders bold text and lists in the lesson content', async () => {
    const { container } = renderPanel(false, { ...viewModel, description: 'Ôn <strong>định lý</strong>\n\n- Bài 1\n- Bài 2' })

    await waitFor(() => expect(container.querySelector('.sd-desc-box strong')).toHaveTextContent('định lý'))
    expect(container.querySelectorAll('.sd-desc-box li')).toHaveLength(2)
  })

  it('posts a comment with Enter and a reply under the replied comment', async () => {
    renderPanel(false)
    await screen.findByText('Các em xem lại bài 2')

    const composer = screen.getByLabelText('Viết bình luận...')
    fireEvent.change(composer, { target: { value: '  Em có câu hỏi  ' } })
    fireEvent.keyDown(composer, { key: 'Enter' })
    await waitFor(() => expect(api.createSessionComment).toHaveBeenCalledWith('session-1', {
      content: 'Em có câu hỏi',
      parentCommentId: null,
    }))

    const other = screen.getByText('Bạn khác trả lời').closest('.sd-comment') as HTMLElement
    fireEvent.click(within(other).getByRole('button', { name: 'Trả lời' }))
    const reply = await screen.findByLabelText('Viết trả lời...')
    fireEvent.change(reply, { target: { value: 'Mình đồng ý' } })
    const replyComposer = reply.closest('.sd-comment-composer') as HTMLElement
    fireEvent.click(within(replyComposer).getByRole('button', { name: 'Trả lời' }))
    await waitFor(() => expect(api.createSessionComment).toHaveBeenLastCalledWith('session-1', {
      content: 'Mình đồng ý',
      parentCommentId: 'other',
    }))
  })

  it('makes the thread read-only when the session is cancelled', async () => {
    api.getSessionComments.mockResolvedValue({
      canComment: false,
      cannotCommentReason: 'Buổi học đã hủy nên không thể bình luận.',
      comments: [],
    })
    renderPanel(true)

    expect(await screen.findByText('Buổi học đã hủy nên không thể bình luận.')).toBeInTheDocument()
    expect(screen.getByText('Chưa có bình luận nào.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Viết bình luận...')).not.toBeInTheDocument()
  })
})
