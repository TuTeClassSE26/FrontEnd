import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LearningPathWorkspace } from '@/features/learning-path/components/LearningPathWorkspace'
import { tomorrowISO } from '@/features/learning-path/components/LearningPathSetup'
import { LearningPathPublishConfirm } from '@/features/learning-path/components/LearningPathPublishConfirm'

function renderAtSetup(purpose: 'review' | 'personal' = 'review') {
  render(<LearningPathWorkspace />)
  if (purpose === 'personal') fireEvent.click(screen.getByRole('button', { name: /Củng cố \/ Nâng cao cá nhân/ }))
  fireEvent.click(screen.getByRole('button', { name: /Tiếp tục thiết lập/ }))
  fireEvent.change(screen.getByLabelText(/Ngày bắt đầu/), { target: { value: tomorrowISO() } })
}

function chooseOption(label: string, option: string) {
  fireEvent.focus(screen.getByRole('combobox', { name: label }))
  fireEvent.click(screen.getByRole('option', { name: option }))
}

async function generatePlan() {
  fireEvent.click(screen.getByRole('button', { name: /Tạo đề xuất lộ trình/ }))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: /Tạo đề xuất/ }))
  await screen.findByRole('tab', { name: /Bản đồ lộ trình/ })
}

describe('learning path flow', () => {
  beforeEach(() => localStorage.clear())

  it('chooses a purpose before moving to setup and can go back', () => {
    render(<LearningPathWorkspace />)
    const personal = screen.getByRole('button', { name: /Củng cố \/ Nâng cao cá nhân/ })
    fireEvent.click(personal)
    expect(personal).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Ôn tập theo giai đoạn/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Củng cố / Nâng cao cá nhân', { selector: '.lp-purpose-page-footer strong' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục thiết lập/ }))
    expect(screen.getByRole('combobox', { name: 'Học sinh' })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Mục tiêu' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Quay lại/ }))
    expect(screen.getByRole('button', { name: /Củng cố \/ Nâng cao cá nhân/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the subject attached to its class', () => {
    renderAtSetup()
    chooseOption('Lớp học', '11B1 · Ngữ văn')
    expect(screen.getByRole('combobox', { name: 'Lớp học' })).toHaveValue('11B1 · Ngữ văn')
    expect(screen.getByRole('checkbox', { name: /Chọn Đọc hiểu & viết · Ngữ văn/ })).toBeInTheDocument()
    expect(screen.queryByLabelText('Môn học')).not.toBeInTheDocument()
  })

  it('filters class options by search text without accents', () => {
    renderAtSetup()
    const input = screen.getByRole('combobox', { name: 'Lớp học' })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'ngu van' } })
    expect(within(screen.getByRole('listbox', { name: 'Lớp học' })).getAllByRole('option').map(option => option.textContent)).toEqual(['11B1 · Ngữ văn'])
  })

  it('keeps the first student of a new class and changes personal topics with the goal', () => {
    renderAtSetup('personal')
    chooseOption('Lớp học', '10A2 · Toán')
    expect(screen.getByRole('combobox', { name: 'Học sinh' })).toHaveValue('Phạm Khánh Linh')
    fireEvent.click(screen.getByRole('radio', { name: /^Củng cố:/ }))
    expect(screen.getByText('4/8 topic đã chọn')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /^Nâng cao:/ }))
    expect(screen.getByRole('radio', { name: /^Nâng cao:/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('4/8 topic đã chọn')).toBeInTheDocument()
    expect(screen.getAllByText('Củng cố', { selector: '.lp-personal-tag--goal' }).length).toBe(4)
    expect(screen.getAllByText('Nâng cao', { selector: '.lp-personal-tag--goal' }).length).toBe(4)
    fireEvent.click(screen.getByRole('radio', { name: /^Củng cố \+ Nâng cao:/ }))
    expect(screen.getByText('8/8 topic đã chọn')).toBeInTheDocument()
  })

  it('lets the teacher override the thinking level and the goal of a topic', () => {
    renderAtSetup('personal')
    const level = screen.getByRole('combobox', { name: 'Mức độ tư duy: Hàm số' })
    expect(level).toHaveValue('Thông hiểu')
    expect(within(level).getAllByRole('option').map(option => option.textContent)).toEqual(['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao'])
    fireEvent.change(level, { target: { value: 'Vận dụng cao' } })
    expect(screen.getByRole('combobox', { name: 'Mức độ tư duy: Hàm số' })).toHaveValue('Vận dụng cao')
    fireEvent.click(screen.getByRole('button', { name: /^Hàm số: Nâng cao/ }))
    expect(screen.getByRole('button', { name: /^Hàm số: Củng cố/ })).toBeInTheDocument()
    expect(screen.getAllByText('Củng cố', { selector: '.lp-personal-tag--goal' }).length).toBe(5)
  })

  it('opens the competency profile as a side panel that pushes the page, and closes it', () => {
    renderAtSetup('personal')
    fireEvent.click(screen.getByRole('button', { name: /Xem hồ sơ năng lực học sinh/ }))
    const dialog = screen.getByRole('dialog', { name: 'Hồ sơ năng lực' })
    expect(within(dialog).getByText('Nguyễn Minh Anh')).toBeInTheDocument()
    expect(within(dialog).getByText(/Diễn biến điểm/)).toBeInTheDocument()
    expect(within(dialog).getByText('Cây năng lực')).toBeInTheDocument()
    expect(within(dialog).getByText('Lỗi thường gặp')).toBeInTheDocument()
    expect(within(dialog).getByText(/Dựa trên 12 bài luyện/)).toBeInTheDocument()
    expect(document.querySelector('.lp-shell--profile')).not.toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Hồ sơ năng lực' })).not.toBeInTheDocument()
    expect(document.querySelector('.lp-shell--profile')).toBeNull()
  })

  it('lets the teacher pick the date range of the score trend', () => {
    renderAtSetup('personal')
    fireEvent.click(screen.getByRole('button', { name: /Xem hồ sơ năng lực học sinh/ }))
    const dialog = screen.getByRole('dialog', { name: 'Hồ sơ năng lực' })
    expect(within(dialog).getByText('Diễn biến điểm · 7 bài kiểm tra')).toBeInTheDocument()
    expect(within(dialog).getByText('5.2 → 6.5')).toBeInTheDocument()
    expect(within(dialog).getByRole('img', { name: /Điểm từ 5.2 ngày 20\/08 đến 6.5 ngày 05\/11/ })).toBeInTheDocument()

    fireEvent.change(within(dialog).getByLabelText('Từ ngày'), { target: { value: '2026-10-01' } })
    expect(within(dialog).getByText('Diễn biến điểm · 4 bài kiểm tra')).toBeInTheDocument()
    expect(within(dialog).getByText('6.0 → 6.5')).toBeInTheDocument()

    fireEvent.change(within(dialog).getByLabelText('Đến ngày'), { target: { value: '2026-10-12' } })
    expect(within(dialog).getByText('Diễn biến điểm · 2 bài kiểm tra')).toBeInTheDocument()
    expect(within(dialog).getByText('6.0 → 6.3')).toBeInTheDocument()

    fireEvent.change(within(dialog).getByLabelText('Từ ngày'), { target: { value: '2026-10-15' } })
    expect(within(dialog).getByLabelText('Đến ngày')).toHaveValue('2026-10-15')
    expect(within(dialog).getByText('Không có bài kiểm tra trong khoảng này.')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem tất cả' }))
    expect(within(dialog).getByText('Diễn biến điểm · 7 bài kiểm tra')).toBeInTheDocument()
  })

  it('shows mixed parent states when a topic is deselected', () => {
    renderAtSetup()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hàm số' }))
    expect(screen.getByRole('checkbox', { name: 'Chọn bài Hàm số và đồ thị' })).toHaveAttribute('aria-checked', 'mixed')
    expect(screen.getByRole('checkbox', { name: /Chọn Chương 1/ })).toHaveAttribute('aria-checked', 'mixed')
    expect(screen.getByText('Đã chọn 3 chương · 4 bài · 7 topic')).toBeInTheDocument()
  })

  it('shows the selected file name for the upload source', () => {
    renderAtSetup()
    fireEvent.click(screen.getByRole('button', { name: /Tải tài liệu/ }))
    expect(screen.getByText(/Chưa chọn tệp/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Tài liệu tham khảo/), { target: { files: [new File(['demo'], 'outline.pdf', { type: 'application/pdf' })] } })
    expect(screen.getByText('outline.pdf')).toBeInTheDocument()
  })

  it('lets the teacher edit a suggested group', () => {
    renderAtSetup()
    fireEvent.change(screen.getByLabelText('Phạm vi học sinh'), { target: { value: 'Nhóm cần củng cố' } })
    fireEvent.click(screen.getByRole('button', { name: /Chỉnh nhóm · 2 học sinh/ }))
    fireEvent.change(screen.getByLabelText('Tìm học sinh'), { target: { value: 'thu ha' } })
    expect(screen.getByLabelText('Lê Thu Hà')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nguyễn Minh Anh')).not.toBeInTheDocument()
    expect(document.querySelector('.lp-group-avatar')).toHaveTextContent('TH')
    fireEvent.click(screen.getByLabelText('Lê Thu Hà'))
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    expect(screen.getByRole('button', { name: /Chỉnh nhóm · 3 học sinh/ })).toBeInTheDocument()
  })

  it('opens the map after generating and has no weekly plan view', async () => {
    renderAtSetup()
    await generatePlan()
    expect(screen.getByRole('tab', { name: /Bản đồ lộ trình/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tab', { name: /Kế hoạch theo tuần/ })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Phân bổ nội dung/ })).toBeInTheDocument()
  })

  it('shows chapters and the planned start and end dates before generating', async () => {
    renderAtSetup()
    fireEvent.click(screen.getByRole('button', { name: /Tạo đề xuất lộ trình/ }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/\d+ chương · \d+ bài · \d+ topic/)).toBeInTheDocument()
    expect(dialog.getByText('Thời gian')).toBeInTheDocument()
    expect(dialog.getByText(/\d{2}\/\d{2} → \d{2}\/\d{2}\/\d{4}/)).toBeInTheDocument()
  })

  it('reads the allocation table chapter by chapter and opens a chapter to see lessons and topics', async () => {
    renderAtSetup()
    await generatePlan()
    fireEvent.click(screen.getByRole('tab', { name: /Phân bổ nội dung/ }))
    expect(screen.getByText('Số câu hỏi theo từng tuần. Mở rộng một nhánh để xem số ở topic, thu gọn thì số được cộng dồn lên nhánh đó.')).toBeInTheDocument()
    // no reward card, no duration row and no footer buttons on this tab
    expect(screen.queryByText('Phần thưởng học tập')).not.toBeInTheDocument()
    expect(screen.queryByText(/Tổng thời lượng/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Duyệt và giao' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Quay lại/ })).not.toBeInTheDocument()
    const table = document.querySelector('.lp-alloc-tbl') as HTMLElement
    expect(table.querySelectorAll('tr.is-chapter').length).toBeGreaterThan(0)
    expect(table.querySelectorAll('tr.is-lesson').length).toBeGreaterThan(0)
    expect(table.querySelectorAll('tr.is-topic').length).toBeGreaterThan(0)
    const firstLesson = within(table).getAllByRole('button', { expanded: true }).at(-1)!
    fireEvent.click(firstLesson)
    expect(table.querySelectorAll('tr.is-topic')).toHaveLength(0)
    fireEvent.click(firstLesson)
    expect(table.querySelectorAll('tr.is-topic').length).toBeGreaterThan(0)
  })

  it('asks for a last confirmation before approving and saves without claiming delivery', () => {
    let confirmed = 0
    const { rerender } = render(
      <LearningPathPublishConfirm audience="Lớp 9A1" weeks={4} sessions={14} tasks={56} ready done={false} onCancel={() => {}} onConfirm={() => (confirmed += 1)} />,
    )
    const dialog = within(screen.getByRole('alertdialog'))
    expect(dialog.getByText(/4 tuần · 14 buổi · 56 nhiệm vụ/)).toBeInTheDocument()
    fireEvent.click(dialog.getByRole('button', { name: 'Duyệt và giao' }))
    expect(confirmed).toBe(1)
    rerender(<LearningPathPublishConfirm audience="Lớp 9A1" weeks={4} sessions={14} tasks={56} ready done onCancel={() => {}} onConfirm={() => {}} />)
    expect(screen.getByText(/chưa gửi tới học sinh/)).toBeInTheDocument()
  })
})
