import { Alert, Button, Empty } from 'antd';
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage';
import { useAttendanceDraft } from '../hooks/useAttendanceDraft';
import { useAttendanceNow, useSaveAttendance, useSessionAttendance } from '../hooks/useSessionAttendance';
import type { AttendanceSheet } from '../types/attendance.types';
import { attendanceLockText } from '../utils/attendance.utils';
import { AttendanceTable } from './attendance-taking/AttendanceTable';
import './attendance.css';

interface Props {
  sessionId: string;
  className: string;
}

export function TeacherSessionAttendancePanel({ sessionId, className }: Props) {
  const query = useSessionAttendance(sessionId);
  if (query.isLoading) return <p className="teacher-session-sheet__state">Đang tải điểm danh…</p>;
  if (query.isError || !query.data) {
    return <button type="button" className="teacher-session-attendance" onClick={() => void query.refetch()}>Không thể tải điểm danh. Thử lại</button>;
  }
  return <SessionAttendanceEditor sheet={query.data} receivedAt={query.dataUpdatedAt} className={className} onReload={() => query.refetch()} />;
}

function SessionAttendanceEditor({
  sheet,
  receivedAt,
  className,
  onReload,
}: {
  sheet: AttendanceSheet;
  receivedAt: number;
  className: string;
  onReload: () => Promise<unknown>;
}) {
  const state = useAttendanceDraft(sheet);
  const save = useSaveAttendance(sheet.sessionId);
  const now = useAttendanceNow(sheet.serverNow, receivedAt);
  const neverOpened = !sheet.hasOpened && now >= Date.parse(sheet.endDateTime);
  const canEdit = sheet.canEdit && !neverOpened;
  const reason = neverOpened ? 'NeverOpened' : sheet.lockReason;
  const disabled = !canEdit || save.isPending || state.stale;
  const present = Object.values(state.draft).filter(status => status === 'Present').length;
  const absent = Object.values(state.draft).filter(status => status === 'Absent').length;

  async function submit() {
    try {
      const next = await save.mutateAsync({
        expectedVersion: state.baseline.version,
        rosterToken: state.baseline.rosterToken,
        students: state.baseline.students.map(student => ({ studentId: student.studentId, status: state.draft[student.studentId] })),
      });
      state.reset(next);
    } catch { /* The alert below keeps the draft. */ }
  }

  return <section className="teacher-session-sheet" aria-label={`Điểm danh ${className}`}>
    {!canEdit && <p className="teacher-session-sheet__lock">{attendanceLockText(reason)}</p>}
    {!canEdit && state.dirty && <Alert type="warning" showIcon title="Thay đổi nháp chưa được lưu. Buổi học hiện không cho phép chỉnh sửa." />}
    {state.stale && <Alert type="warning" showIcon title="Điểm danh hoặc danh sách học sinh đã thay đổi ở phiên khác."
      action={<Button onClick={() => { state.reset(sheet); save.reset(); }}>Tải lại</Button>} />}
    {save.error && <Alert type="error" showIcon title={getApiErrorMessage(save.error, 'Lưu điểm danh thất bại.')}
      action={<Button onClick={() => { state.reset(sheet); save.reset(); void onReload(); }}>Tải lại</Button>} />}
    <div className="attendance-counts" aria-live="polite">
      <div className="attendance-counts__item attendance-counts__item--present"><span>Có mặt</span><strong>{present}</strong></div>
      <div className="attendance-counts__item attendance-counts__item--absent"><span>Vắng</span><strong>{absent}</strong></div>
      <div className="attendance-counts__item attendance-counts__item--total"><span>Tổng</span><strong>{state.baseline.students.length}</strong></div>
    </div>
    <div className="attendance-toolbar">
      <Button className="attendance-toolbar__present" disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Present')}>Có mặt tất cả</Button>
      <Button className="attendance-toolbar__absent" disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Absent')}>Vắng tất cả</Button>
      <Button type="primary" className="attendance-save-btn" loading={save.isPending}
        disabled={disabled || !state.dirty || state.baseline.students.length === 0}
        onClick={() => void submit()}>Lưu</Button>
    </div>
    {state.baseline.students.length
      ? <AttendanceTable students={state.baseline.students} draft={state.draft} disabled={disabled} onChange={state.setStatus} />
      : <Empty description="Lớp chưa có học sinh để điểm danh" />}
  </section>;
}
