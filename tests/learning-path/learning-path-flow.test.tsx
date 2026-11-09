import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LearningPathWorkspace } from '@/features/learning-path/components/LearningPathWorkspace'
import { tomorrowISO } from '@/features/learning-path/components/LearningPathSetup'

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
  await screen.findByRole('tab', { name: /Kế hoạch theo tuần/ })
}

/** Counts what the open week renders, so tests do not depend on which lessons the plan generated. */
function weekCounts() {
  return {
    sessions: document.querySelectorAll('.lp-bp-session').length,
    tasks: document.querySelectorAll('.lp-bp-task').length,
  }
}

/** Title of the first task of the open week, read from its edit button. */
function firstTaskTitle() {
  const button = screen.getAllByRole('button', { name: /^Sửa (?!buổi \d)/ })[0]
  return (button.getAttribute('aria-label') ?? '').replace(/^Sửa /, '')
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

  it('builds the plan from step 2: every week gets the chosen number of sessions', async () => {
    renderAtSetup()
    await generatePlan()
    // Default setup: 3 weeks, five study days, so each week holds five sessions and none of them is flagged.
    expect(weekCounts().sessions).toBe(5)
    expect(screen.queryByText(/thứ đã chọn ở bước 2/)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Sửa buổi \d+$/ })).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: /Tuần 3/ }))
    expect(weekCounts().sessions).toBe(5)
  })

  it('builds by week, edits a task and adds a session', async () => {
    renderAtSetup()
    await generatePlan()
    expect(screen.getByRole('tab', { name: /Kế hoạch theo tuần/ })).toHaveAttribute('aria-selected', 'true')
    const before = weekCounts()
    const title = firstTaskTitle()
    fireEvent.click(screen.getAllByRole('button', { name: `Sửa ${title}` })[0])
    expect(screen.getByRole('dialog')).toHaveTextContent('Sửa nhiệm vụ')
    fireEvent.change(screen.getByLabelText('Tên nhiệm vụ'), { target: { value: 'Luyện tập mới' } })
    fireEvent.click(screen.getByRole('button', { name: /^Lưu$/ }))
    expect(screen.getByText('Đã lưu nhiệm vụ.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sửa Luyện tập mới' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Thêm buổi/ }))
    expect(weekCounts().sessions).toBe(before.sessions + 1)
  })

  it('discards an unfinished new task and deletes an existing one', async () => {
    renderAtSetup()
    await generatePlan()
    const before = weekCounts()
    fireEvent.click(screen.getAllByRole('button', { name: /Thêm nhiệm vụ/ })[0])
    expect(screen.getByRole('dialog')).toHaveTextContent('Sửa nhiệm vụ')
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Bỏ thay đổi' }))
    expect(screen.queryByText('Nhiệm vụ mới')).not.toBeInTheDocument()
    expect(weekCounts().tasks).toBe(before.tasks)
    const title = firstTaskTitle()
    fireEvent.click(screen.getAllByRole('button', { name: `Xóa ${title}` })[0])
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xóa nhiệm vụ' }))
    expect(weekCounts().tasks).toBe(before.tasks - 1)
  })

  it('shows missing questions, opens a question and lets AI fill the gaps', async () => {
    renderAtSetup()
    await generatePlan()
    expect(screen.getByRole('button', { name: /AI tạo câu còn thiếu \(\d+ câu\)/ })).toBeInTheDocument()

    const title = firstTaskTitle()
    fireEvent.click(screen.getAllByRole('button', { name: `Xem câu hỏi của ${title}` })[0])
    const questions = screen.getByLabelText(`Câu hỏi của ${title}`)
    fireEvent.click(within(questions).getAllByRole('button', { name: /^Sửa câu 1:/ })[0])
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Sửa câu hỏi')
    fireEvent.change(within(dialog).getByLabelText('Đề bài'), { target: { value: 'Câu hỏi đã sửa' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }))
    expect(screen.getByText('Đã lưu câu hỏi.')).toBeInTheDocument()
    expect(screen.getByText('Câu hỏi đã sửa')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /AI tạo câu còn thiếu/ }))
    expect(screen.queryByRole('button', { name: /AI tạo câu còn thiếu/ })).not.toBeInTheDocument()
  })

  it('lists sessions in order and deletes one after confirmation', async () => {
    renderAtSetup()
    await generatePlan()
    const labels = () => screen.getAllByRole('button', { name: /^Sửa buổi \d+$/ }).map(item => item.getAttribute('aria-label'))
    expect(labels()).toEqual(['Sửa buổi 1', 'Sửa buổi 2', 'Sửa buổi 3', 'Sửa buổi 4', 'Sửa buổi 5'])
    const before = weekCounts()

    fireEvent.click(screen.getByRole('button', { name: 'Xóa buổi 1' }))
    const confirm = within(screen.getByRole('alertdialog'))
    expect(confirm.getByText(/chuyển sang các buổi còn lại/)).toBeInTheDocument()
    fireEvent.click(confirm.getByRole('button', { name: 'Giữ lại' }))
    expect(labels()).toHaveLength(5)

    fireEvent.click(screen.getByRole('button', { name: 'Xóa buổi 1' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xóa buổi' }))
    // Sessions are renumbered and the deleted session's tasks moved to the others.
    expect(labels()).toEqual(['Sửa buổi 1', 'Sửa buổi 2', 'Sửa buổi 3', 'Sửa buổi 4'])
    expect(weekCounts().tasks).toBe(before.tasks)
    expect(screen.getByText(/thứ đã chọn ở bước 2/)).toBeInTheDocument()
  })

  it('adds a week, then deletes weeks after confirmation and renumbers the rest', async () => {
    renderAtSetup()
    await generatePlan()
    const weekLabels = () => screen.getAllByRole('button', { name: /^Xóa tuần \d+$/ }).map(item => item.getAttribute('aria-label'))
    expect(weekLabels()).toEqual(['Xóa tuần 1', 'Xóa tuần 2', 'Xóa tuần 3'])
    fireEvent.click(screen.getByRole('button', { name: /Thêm tuần/ }))
    expect(weekLabels()).toHaveLength(4)

    fireEvent.click(screen.getByRole('button', { name: 'Xóa tuần 4' }))
    const confirm = within(screen.getByRole('alertdialog'))
    expect(confirm.getByText(/Các tuần sau được đánh số lại/)).toBeInTheDocument()
    fireEvent.click(confirm.getByRole('button', { name: 'Giữ lại' }))
    expect(weekLabels()).toHaveLength(4)

    fireEvent.click(screen.getByRole('button', { name: 'Xóa tuần 1' }))
    expect(within(screen.getByRole('alertdialog')).getByText(/sẽ được chuyển sang tuần 1/)).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xóa tuần' }))
    expect(weekLabels()).toEqual(['Xóa tuần 1', 'Xóa tuần 2', 'Xóa tuần 3'])
    expect(screen.getByText(/Đã xóa tuần 1, chuyển \d+ bài học sang tuần 1/)).toBeInTheDocument()
  })

  it('moves a session to another day and locks the days other sessions already use', async () => {
    renderAtSetup()
    await generatePlan()
    fireEvent.click(screen.getByRole('button', { name: 'Sửa buổi 1' }))
    const dialog = within(screen.getByRole('dialog'))
    // T2 is this session; T3 … T6 hold the other four sessions; T7 and CN are free.
    expect(dialog.getByRole('radio', { name: /^T2 / })).toBeChecked()
    expect(dialog.getByRole('radio', { name: /^T3 .*đã có Buổi 2/ })).toBeDisabled()
    expect(dialog.getByRole('radio', { name: /^T7 / })).toBeEnabled()
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
    fireEvent.click(dialog.getByRole('radio', { name: /^T7 / }))
    fireEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }))
    expect(screen.getByText('Đã lưu buổi học.')).toBeInTheDocument()
    // the moved session is now the last one of the week and the others are renumbered
    const lastCard = document.querySelectorAll('.lp-bp-session')[4]
    expect(lastCard).toHaveTextContent(/Buổi 5 · T7/)
    // the others keep their own days instead of sliding up
    expect(document.querySelectorAll('.lp-bp-session')[0]).toHaveTextContent(/Buổi 1 · T3/)
  })

  it('edits a task in the drawer: play mode, number of questions, session time and missing questions', async () => {
    renderAtSetup()
    await generatePlan()
    const title = firstTaskTitle()
    fireEvent.click(screen.getAllByRole('button', { name: `Sửa ${title}` })[0])
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByRole('radio', { name: /Quiz battle/ })).toBeInTheDocument()
    fireEvent.click(dialog.getByRole('radio', { name: /Fill-in/ }))
    expect(dialog.getByRole('radio', { name: /Fill-in/ })).toBeChecked()

    // one more question than the task has: a missing row appears with the AI / own-writing choices
    const before = dialog.queryAllByText('Chưa có câu hỏi').length
    fireEvent.click(dialog.getByRole('button', { name: 'Tăng số câu' }))
    expect(dialog.getAllByText('Chưa có câu hỏi')).toHaveLength(before + 1)
    expect(dialog.getByText(/câu chưa xử lý — áp dụng cho tất cả/)).toBeInTheDocument()

    // time per question changes the length of the task and the session bar
    fireEvent.change(dialog.getByLabelText('Thời gian / câu'), { target: { value: '1' } })
    expect(dialog.getAllByText(/Còn trống|Vượt/).length).toBeGreaterThan(0)

    fireEvent.click(dialog.getByRole('button', { name: /AI tạo tất cả/ }))
    expect(dialog.queryByText('Chưa có câu hỏi')).not.toBeInTheDocument()
    expect(dialog.queryByText(/câu chưa xử lý/)).not.toBeInTheDocument()
    fireEvent.click(dialog.getByRole('button', { name: /^Lưu$/ }))
    expect(screen.getByText('Đã lưu nhiệm vụ.')).toBeInTheDocument()
  })

  it('writes a missing question by hand and opens it for editing right after saving the task', async () => {
    renderAtSetup()
    await generatePlan()
    fireEvent.click(screen.getAllByRole('button', { name: /Thêm nhiệm vụ/ })[0])
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.click(dialog.getAllByRole('button', { name: /Tự soạn/ })[0])
    expect(screen.getByRole('dialog')).toHaveTextContent('Sửa câu hỏi')
  })

  it('edits a question: type of question, answers, hints and explanation', async () => {
    renderAtSetup()
    await generatePlan()
    const title = firstTaskTitle()
    fireEvent.click(screen.getAllByRole('button', { name: `Xem câu hỏi của ${title}` })[0])
    fireEvent.click(within(screen.getByLabelText(`Câu hỏi của ${title}`)).getAllByRole('button', { name: /^Sửa câu 1:/ })[0])
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByRole('radio', { name: /Một đáp án/ })).toBeChecked()
    expect(dialog.getByText('Sửa ở đây không ảnh hưởng câu gốc trong kho')).toBeInTheDocument()

    // several correct answers
    fireEvent.click(dialog.getByRole('radio', { name: /Nhiều đáp án/ }))
    const marks = dialog.getAllByRole('checkbox', { name: /^Đáp án đúng/ })
    fireEvent.click(marks[0])
    expect(marks[0]).toBeChecked()
    expect(marks[1]).toBeChecked() // the previous single answer stays correct

    // typed answer hides the options
    fireEvent.click(dialog.getByRole('radio', { name: /Điền đáp án/ }))
    expect(dialog.queryByLabelText('Phương án 1')).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
    fireEvent.change(dialog.getByLabelText('Đáp án chính xác'), { target: { value: '(0; -4)' } })

    fireEvent.click(dialog.getByRole('button', { name: /Thêm$/ }))
    fireEvent.change(dialog.getByLabelText('Gợi ý 1'), { target: { value: 'Cho x = 0' } })
    fireEvent.change(dialog.getByLabelText('Giải thích'), { target: { value: 'Thay x = 0 vào hàm số.' } })
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled()
    fireEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }))
    expect(screen.getByText('Đã lưu câu hỏi.')).toBeInTheDocument()
  })

  it('shows chapters and the planned start and end dates before generating', async () => {
    renderAtSetup()
    fireEvent.click(screen.getByRole('button', { name: /Tạo đề xuất lộ trình/ }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/\d+ chương · \d+ bài · \d+ topic/)).toBeInTheDocument()
    expect(dialog.getByText('Dự kiến')).toBeInTheDocument()
    expect(dialog.getByText(/\d{2}\/\d{2}\/\d{4} → \d{2}\/\d{2}\/\d{4}/)).toBeInTheDocument()
  })

  it('lets the teacher tick study days and warns in step 3 when a week does not match them', async () => {
    renderAtSetup()
    fireEvent.click(screen.getByRole('checkbox', { name: 'T7' }))
    const summary = within(screen.getByLabelText('Tổng hợp thời gian'))
    expect(summary.getByText('6')).toBeInTheDocument()
    expect(summary.getByText('270')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'T7' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'T6' }))
    fireEvent.change(screen.getByLabelText(/Thời lượng mỗi buổi/), { target: { value: '60' } })
    expect(within(screen.getByLabelText('Tổng hợp thời gian')).getByText('240')).toBeInTheDocument()
    await generatePlan()
    expect(weekCounts().sessions).toBe(4)
    expect(screen.queryByText(/thứ đã chọn ở bước 2/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Thêm buổi/ }))
    expect(screen.getByText(/nhiều hơn 4 thứ đã chọn ở bước 2 \(T2, T3, T4, T5\)/)).toBeInTheDocument()
    expect(screen.getAllByText(/Chưa có thứ/).length).toBeGreaterThan(0)
  })

  it('edits rewards in a drawer and only applies them on save', async () => {
    renderAtSetup()
    await generatePlan()
    fireEvent.click(screen.getByRole('button', { name: /Thiết lập phần thưởng/ }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getAllByText('Tỷ lệ nhiệm vụ hoàn thành', { exact: false }).length).toBeGreaterThan(0)
    fireEvent.click(dialog.getByRole('button', { name: /Thêm điều kiện/ }))
    expect(dialog.getAllByText('VÀ').length).toBeGreaterThanOrEqual(2)
    // the link between two conditions flips between VÀ and HOẶC, in the list and in the preview
    fireEvent.click(dialog.getByRole('button', { name: /^Nối điều kiện 2 và 3 bằng VÀ/ }))
    expect(dialog.getByRole('button', { name: /^Nối điều kiện 2 và 3 bằng HOẶC/ })).toBeInTheDocument()
    expect(dialog.getAllByText('HOẶC').length).toBeGreaterThanOrEqual(2)
    fireEvent.click(dialog.getByRole('button', { name: 'Hủy' }))
    expect(screen.getByText(/2 phần thưởng đang bật/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Thiết lập phần thưởng/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Xóa phần thưởng/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Lưu$/ }))
    expect(screen.getByText('Đã lưu phần thưởng.')).toBeInTheDocument()
    expect(screen.getByText(/1 phần thưởng đang bật/)).toBeInTheDocument()
  })

  it('updates the review from plan edits and saves without claiming delivery', async () => {
    renderAtSetup()
    await generatePlan()
    fireEvent.click(screen.getByRole('tab', { name: /Tổng nội dung & phân bổ/ }))
    expect(screen.getByText('Số câu theo topic và tuần')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /Kế hoạch theo tuần/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Xóa buổi 1' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xóa buổi' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }))
    expect(screen.getByRole('region', { name: 'Xem trước lộ trình học sinh nhận được' })).toBeInTheDocument()
    expect(screen.getByText(/^14 buổi · \d+ nhiệm vụ$/)).toBeInTheDocument()
    expect(
      document.querySelector('.lp-rv-status')?.textContent,
    ).toMatch(/vẫn có thể giao được|sẵn sàng để giao/)
    fireEvent.click(screen.getByRole('button', { name: 'Phê duyệt và giao' }))
    expect(screen.getByText(/Chưa học sinh nào nhận được lộ trình/, { selector: '.lp-publish-state' })).toBeInTheDocument()
    expect(localStorage.getItem('teacher-learning-path-draft-v1')).toContain('"purpose":"review"')
    fireEvent.click(screen.getAllByRole('button', { name: /^Sửa buổi \d+ tuần \d+$/ })[0])
    expect(screen.getByRole('tab', { name: /Kế hoạch theo tuần/ })).toBeInTheDocument()
  })
})
