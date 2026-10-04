import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeacherAttendanceModal } from '@/features/attendance/components/attendance-taking/TeacherAttendanceModal';
import { SessionAttendanceMetaCard } from '@/features/attendance/components/SessionAttendanceMetaCard';
import { attendanceApi } from '@/features/attendance/api/attendance.api';
import type { AttendanceSheet, MyAttendance } from '@/features/attendance/types/attendance.types';

vi.mock('@/features/attendance/api/attendance.api', () => ({
  attendanceApi: { sheet: vi.fn(), save: vi.fn(), mine: vi.fn() },
}));
function fixture(): AttendanceSheet {
  const now = Date.now();
  return { sessionId: 'session-a', version: 1, rosterToken: 'roster-a',
    serverNow: new Date(now).toISOString(), startDateTime: new Date(now - 3600000).toISOString(),
    endDateTime: new Date(now + 3600000).toISOString(), editableUntil: null,
    hasOpened: true, canEdit: true, lockReason: null, savedAt: null,
    students: [
      { studentId: 'a', fullName: 'Nguyễn An', studentCode: null, status: 'Present', checkedAt: null },
      { studentId: 'b', fullName: 'Trần Bình', studentCode: null, status: null, checkedAt: null },
    ] };
}
function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
function renderModal(sheet = fixture()) {
  const close = vi.fn();
  const reload = vi.fn().mockResolvedValue(undefined);
  const props = { sheet, receivedAt: Date.now(), className: 'Toán 10A', onClose: close, onReload: reload };
  return { ...render(<TeacherAttendanceModal {...props} />, { wrapper: wrapper() }), close, props };
}

describe('Teacher attendance switches', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('selects everyone as present in a new unsaved draft and saves only on click', async () => {
    const sheet = fixture();
    const unopened = { ...sheet, hasOpened: false, version: 0,
      students: sheet.students.map(s => ({ ...s, status: null, checkedAt: null })) };
    vi.mocked(attendanceApi.save).mockResolvedValue({
      ...unopened, version: 1, hasOpened: true,
      students: unopened.students.map(s => ({ ...s, status: 'Present' })),
    });
    renderModal(unopened);
    expect(screen.queryByText(/Chọn sẵn Có mặt/)).not.toBeInTheDocument();
    screen.getAllByRole('switch').forEach(s => expect(s).toBeChecked());
    expect(document.querySelector('.attendance-counts__item--present')).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
    expect(attendanceApi.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(attendanceApi.save).toHaveBeenCalledWith('session-a', {
      expectedVersion: 0, rosterToken: 'roster-a',
      students: [{ studentId: 'a', status: 'Present' }, { studentId: 'b', status: 'Present' }],
    }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled());
  });
  it('asks before discarding the default-present draft without saving', async () => {
    const sheet = fixture();
    const { close } = renderModal({ ...sheet, hasOpened: false,
      students: sheet.students.map(s => ({ ...s, status: null })) });
    fireEvent.click(screen.getByRole('button', { name: 'Đóng', exact: true }));
    expect(screen.getAllByText('Bỏ thay đổi chưa lưu?')).toHaveLength(1);
    expect(attendanceApi.save).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục chỉnh sửa/ }));
    screen.getAllByRole('switch').forEach(s => expect(s).toBeChecked());
    expect(close).not.toHaveBeenCalled();
  });
  it('starts unchanged, toggles present to absent and restores baseline', () => {
    renderModal();
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: 'Nguyễn An: Có mặt' }));
    expect(screen.getByRole('switch', { name: 'Nguyễn An: Vắng' })).not.toBeChecked();
    expect(save).toBeEnabled();
    fireEvent.click(screen.getByRole('switch', { name: 'Nguyễn An: Vắng' }));
    expect(save).toBeDisabled();
    expect(attendanceApi.save).not.toHaveBeenCalled();
  });
  it('keeps unmarked distinct from absent and confirms absent directly', () => {
    renderModal();
    expect(screen.getByRole('switch', { name: 'Trần Bình: Chưa điểm danh' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận vắng: Trần Bình' }));
    expect(screen.getByRole('switch', { name: 'Trần Bình: Vắng' })).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Xác nhận vắng: Trần Bình' })).not.toBeInTheDocument();
  });
  it('bulk actions change all rows only in the draft', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Có mặt tất cả' }));
    screen.getAllByRole('switch').forEach(s => expect(s).toBeChecked());
    fireEvent.click(screen.getByRole('button', { name: 'Vắng tất cả' }));
    screen.getAllByRole('switch').forEach(s => expect(s).not.toBeChecked());
    expect(document.querySelectorAll('.attendance-counts__item')).toHaveLength(3);
    expect(document.querySelector('.attendance-counts__item--unmarked')).not.toBeInTheDocument();
    expect(attendanceApi.save).not.toHaveBeenCalled();
  });
  it('saves to API with version and resets dirty state on success', async () => {
    const sheet = fixture();
    vi.mocked(attendanceApi.save).mockResolvedValue({
      ...sheet, version: 2, students: sheet.students.map(s => ({ ...s, status: 'Absent' })),
    });
    renderModal(sheet);
    fireEvent.click(screen.getByRole('button', { name: 'Vắng tất cả' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(attendanceApi.save).toHaveBeenCalledWith('session-a', {
      expectedVersion: 1, rosterToken: 'roster-a',
      students: [{ studentId: 'a', status: 'Absent' }, { studentId: 'b', status: 'Absent' }],
    }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled());
    expect(screen.queryByText('Đã lưu điểm danh')).not.toBeInTheDocument();
  });
  it('retains draft on error and permits retry', async () => {
    vi.mocked(attendanceApi.save).mockRejectedValue(new Error('offline'));
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Vắng tất cả' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('switch', { name: 'Nguyễn An: Vắng' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
  });
  it('shows one confirmation above attendance and preserves or discards the draft', async () => {
    const { close } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Có mặt tất cả' }));
    const closeButton = screen.getByRole('button', { name: 'Đóng', exact: true });
    fireEvent.click(closeButton);
    fireEvent.click(closeButton);
    expect(close).not.toHaveBeenCalled();
    expect(screen.getAllByText('Bỏ thay đổi chưa lưu?')).toHaveLength(1);
    const confirmWrap = document.querySelector('.confirm-dialog-modal')?.closest('.ant-modal-wrap') as HTMLElement;
    expect(Number(confirmWrap.style.zIndex)).toBeGreaterThan(1000);
    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục chỉnh sửa/ }));
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
    fireEvent.click(closeButton);
    fireEvent.click(screen.getByRole('button', { name: /Bỏ thay đổi/ }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });
  it('does not overwrite dirty draft on background updates and blocks stale writes', () => {
    const sheet = fixture();
    const { rerender, props } = renderModal(sheet);
    fireEvent.click(screen.getByRole('switch', { name: 'Nguyễn An: Có mặt' }));
    rerender(<TeacherAttendanceModal {...props} sheet={{ ...sheet, version: 2 }} />);
    expect(screen.getByRole('switch', { name: 'Nguyễn An: Vắng' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('phiên khác');
  });
  it('keeps a saved sheet editable after the session ended more than 24 hours ago', () => {
    const sheet = fixture();
    renderModal({ ...sheet, endDateTime: new Date(Date.now() - 90000000).toISOString() });
    screen.getAllByRole('switch').forEach(s => expect(s).toBeEnabled());
    fireEvent.click(screen.getByRole('switch', { name: 'Nguyễn An: Có mặt' }));
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
    expect(screen.queryByText('Có thể chỉnh sửa điểm danh')).not.toBeInTheDocument();
  });
  it('opens an ended unsaved session as Present and editable once the sheet exists', async () => {
    const user = userEvent.setup();
    const sheet = fixture();
    vi.mocked(attendanceApi.sheet).mockResolvedValue({
      ...sheet, hasOpened: true, canEdit: true, lockReason: null,
      endDateTime: new Date(Date.now() - 3600000).toISOString(),
      students: sheet.students.map(s => ({ ...s, status: 'Present' })),
    });
    render(<SessionAttendanceMetaCard sessionId={sheet.sessionId} className="Toán 10A" isTeacher />, { wrapper: wrapper() });
    await user.click(await screen.findByRole('button', { name: 'Sửa điểm danh' }));
    expect(screen.queryByText(/Hệ thống đang lưu điểm danh Có mặt/)).not.toBeInTheDocument();
    screen.getAllByRole('switch').forEach(s => expect(s).toBeEnabled());
    expect(screen.getByRole('switch', { name: 'Nguyễn An: Có mặt' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Có mặt tất cả' })).toBeEnabled();
  });
  it('opens a saved sheet from session detail for editing after 24 hours', async () => {
    const user = userEvent.setup();
    const sheet = fixture();
    vi.mocked(attendanceApi.sheet).mockResolvedValue({
      ...sheet, endDateTime: new Date(Date.now() - 90000000).toISOString(), hasOpened: true,
    });
    render(<SessionAttendanceMetaCard sessionId={sheet.sessionId} className="Toán 10A" isTeacher />, { wrapper: wrapper() });
    await user.click(await screen.findByRole('button', { name: 'Sửa điểm danh' }));
    expect(screen.queryByText('Có thể chỉnh sửa điểm danh')).not.toBeInTheDocument();
    screen.getAllByRole('switch').forEach(s => expect(s).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Có mặt tất cả' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Vắng tất cả' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    expect(screen.getByText('Nguyễn An')).toBeInTheDocument();
  });
  it('opens attendance from the whole teacher card by mouse or keyboard', async () => {
    const user = userEvent.setup();
    vi.mocked(attendanceApi.sheet).mockResolvedValue(fixture());
    render(<SessionAttendanceMetaCard sessionId="session-a" className="Toán 10A" isTeacher />, { wrapper: wrapper() });
    const card = await screen.findByRole('button', { name: 'Sửa điểm danh' });
    expect(card).toHaveClass('sd-meta-chip--attend-action');
    expect(card.querySelector('button')).toBeNull();

    await user.click(screen.getByText('Điểm danh', { exact: true }));
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng', exact: true }));

    await user.click(card.querySelector('.sd-attend-icon-btn') as HTMLElement);
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng', exact: true }));

    await user.click(card);
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng', exact: true }));

    card.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng', exact: true }));

    card.focus();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument();
  });
  it('retries the teacher attendance request from anywhere on the error card', async () => {
    vi.mocked(attendanceApi.sheet).mockRejectedValue(new Error('offline'));
    render(<SessionAttendanceMetaCard sessionId="session-a" className="Toán 10A" isTeacher />, { wrapper: wrapper() });
    const card = await screen.findByRole('button', { name: 'Tải lại điểm danh' });
    fireEvent.click(card);
    await waitFor(() => expect(attendanceApi.sheet).toHaveBeenCalledTimes(2));
  });
  it('renders a long roster inside the scrollable table without moving the footer into it', () => {
    const sheet = fixture();
    sheet.students = Array.from({ length: 15 }, (_, index) => ({
      studentId: `student-${index}`, fullName: `Học sinh ${index + 1}`,
      studentCode: null, status: null, checkedAt: null,
    }));
    renderModal(sheet);
    const list = document.querySelector('.attendance-table-scroll');
    expect(list?.querySelectorAll('tbody tr')).toHaveLength(15);
    expect(screen.getByText('Tổng').closest('.attendance-counts__item')).toHaveTextContent('15');
    expect(list?.contains(screen.getByRole('button', { name: 'Lưu thay đổi' }))).toBe(false);
  });
  it('hides the editable chip and idle footer status', () => {
    renderModal();
    expect(screen.queryByText('Có thể chỉnh sửa điểm danh')).not.toBeInTheDocument();
    expect(screen.queryByText(/Có thể sửa đến/)).not.toBeInTheDocument();
    expect(screen.queryByText('Không có thay đổi')).not.toBeInTheDocument();
    expect(document.querySelector('.attendance-status')).not.toBeInTheDocument();
  });
});
describe('Student attendance', () => {
  const mine = (): MyAttendance => ({ ...fixture(), status: 'Present', checkedAt: null, isFinal: false, isInRoster: true });
  it('shows own result without editing controls', async () => {
    vi.mocked(attendanceApi.mine).mockResolvedValue(mine());
    render(<SessionAttendanceMetaCard sessionId="session-a" className="Toán 10A" isTeacher={false} />, { wrapper: wrapper() });
    await screen.findByText('Điểm danh: Có mặt', { exact: true });
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(document.querySelector('.sd-attend-icon-btn')).not.toBeInTheDocument();
    expect(attendanceApi.mine).toHaveBeenCalledWith('session-a');
  });
  it('does not show a failed request as unmarked', async () => {
    vi.mocked(attendanceApi.mine).mockRejectedValue(new Error('offline'));
    render(<SessionAttendanceMetaCard sessionId="session-a" className="Toán 10A" isTeacher={false} />, { wrapper: wrapper() });
    await screen.findByRole('button', { name: 'Tải lại điểm danh' });
    expect(screen.getByText('Điểm danh: Lỗi tải')).toBeInTheDocument();
    expect(screen.queryByText('Chưa điểm danh')).not.toBeInTheDocument();
    expect(document.querySelector('.sd-attend-icon-btn')).not.toBeInTheDocument();
  });
});
