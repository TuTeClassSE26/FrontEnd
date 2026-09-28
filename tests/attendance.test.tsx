import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeacherAttendanceModal } from '@/features/schedules/components/attendance/TeacherAttendanceModal';
import { StudentAttendanceCard } from '@/features/schedules/components/attendance/StudentAttendanceCard';
import { SessionAttendanceSection } from '@/features/schedules/components/attendance/SessionAttendanceSection';
import { attendanceApi } from '@/features/schedules/api/attendance.api';
import type { AttendanceSheet, MyAttendance } from '@/features/schedules/types/attendance.types';

vi.mock('@/features/schedules/api/attendance.api', () => ({
  attendanceApi: { sheet: vi.fn(), save: vi.fn(), mine: vi.fn() },
}));
const confirm = vi.hoisted(() => vi.fn());
vi.mock('@/shared/components/ConfirmDialog', () => ({ confirmDialog: confirm }));
function fixture(): AttendanceSheet {
  const now = Date.now();
  return { sessionId: 'session-a', version: 1, rosterToken: 'roster-a',
    serverNow: new Date(now).toISOString(), startDateTime: new Date(now - 3600000).toISOString(),
    endDateTime: new Date(now + 3600000).toISOString(), editableUntil: new Date(now + 90000000).toISOString(),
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
    expect(screen.queryByText('Chưa điểm danh', { exact: true })).not.toBeInTheDocument();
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
    expect(screen.getByText('Đã lưu điểm danh')).toBeInTheDocument();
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
  it('requires confirmation before discarding changes', () => {
    const { close } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Có mặt tất cả' }));
    fireEvent.click(screen.getByRole('button', { name: 'Đóng', exact: true }));
    expect(close).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Bỏ thay đổi chưa lưu?' }));
    confirm.mock.calls[0][0].onConfirm();
    expect(close).toHaveBeenCalledOnce();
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
  it('locks an expired sheet even if cached canEdit is true', () => {
    const sheet = fixture();
    renderModal({ ...sheet, editableUntil: sheet.serverNow });
    screen.getAllByRole('switch').forEach(s => expect(s).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    expect(screen.getByText('Đã hết thời gian chỉnh sửa.')).toBeInTheDocument();
  });
  it('does not open a new sheet after the end of the session', async () => {
    const sheet = fixture();
    vi.mocked(attendanceApi.sheet).mockResolvedValue({
      ...sheet, hasOpened: false, endDateTime: sheet.serverNow,
    });
    render(<SessionAttendanceSection sessionId={sheet.sessionId} className="Toán 10A" />, { wrapper: wrapper() });
    await screen.findByText(/Buổi học chưa được điểm danh/);
    expect(screen.queryByRole('button', { name: 'Điểm danh', exact: true })).not.toBeInTheDocument();
  });
});
describe('Student attendance', () => {
  const mine = (): MyAttendance => ({ ...fixture(), status: 'Present', checkedAt: null, isFinal: false, isInRoster: true });
  it('shows own result without editing controls', async () => {
    vi.mocked(attendanceApi.mine).mockResolvedValue(mine());
    render(<StudentAttendanceCard sessionId="session-a" />, { wrapper: wrapper() });
    await screen.findByText('Có mặt', { exact: true });
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(attendanceApi.mine).toHaveBeenCalledWith('session-a');
  });
  it('does not show a failed request as unmarked', async () => {
    vi.mocked(attendanceApi.mine).mockRejectedValue(new Error('offline'));
    render(<StudentAttendanceCard sessionId="session-a" />, { wrapper: wrapper() });
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Không tải được kết quả điểm danh.')).toBeInTheDocument();
    expect(screen.queryByText('Chưa điểm danh')).not.toBeInTheDocument();
  });
});
