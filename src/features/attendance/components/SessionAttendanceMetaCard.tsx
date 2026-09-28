import { useState } from 'react';
import { useAttendanceNow, useMyAttendance, useSessionAttendance } from '../hooks/useSessionAttendance';
import { TeacherAttendanceModal } from './attendance-taking/TeacherAttendanceModal';
import { attendanceLabel, attendanceLockText } from '../utils/attendance.utils';
import './attendance.css';

interface Props {
  sessionId: string;
  className: string;
  isTeacher: boolean;
}

function AttendanceIcon({ withCheck = false }: { withCheck?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" />
    {withCheck && <path d="m9 14 2 2 4-4" />}
  </svg>;
}

function AttendanceChip({ label, title }: { label: string; title?: string }) {
  return <div className="sd-meta-chip sd-meta-chip--attend" title={title}>
    <div className="sd-ic sd-ic-violet"><AttendanceIcon /></div>
    <span className="sd-attend-label">{label}</span>
  </div>;
}

function TeacherAttendanceMetaCard({ sessionId, className }: Omit<Props, 'isTeacher'>) {
  const query = useSessionAttendance(sessionId);
  const [open, setOpen] = useState(false);
  const sheet = query.data;
  const now = useAttendanceNow(sheet?.serverNow, query.dataUpdatedAt);
  const reason = sheet && !sheet.hasOpened && now >= Date.parse(sheet.endDateTime) ? 'NeverOpened'
      : sheet?.lockReason ?? null;
  const canEdit = Boolean(sheet?.canEdit && !reason);
  const canOpen = Boolean(sheet && reason !== 'Cancelled' && (canEdit || sheet.hasOpened || reason === 'NeverOpened'));
  const actionLabel = query.error ? 'Tải lại điểm danh'
    : canEdit ? sheet?.hasOpened ? 'Sửa điểm danh' : 'Mở điểm danh'
      : reason === 'NeverOpened' ? 'Đang tạo điểm danh mặc định'
        : canOpen ? 'Xem điểm danh' : attendanceLockText(reason);

  return <>
    <button type="button" className="sd-meta-chip sd-meta-chip--attend sd-meta-chip--attend-action"
      title={query.error ? 'Không tải được điểm danh' : actionLabel}
      aria-label={actionLabel || 'Điểm danh'}
      disabled={!canOpen && !query.error}
      onClick={() => { if (query.error) void query.refetch(); else if (canOpen) setOpen(true); }}>
      <span className="sd-ic sd-ic-violet" aria-hidden="true"><AttendanceIcon /></span>
      <span className="sd-attend-label">Điểm danh</span>
      <span className="sd-attend-icon-btn sd-attend-icon-btn--display" aria-hidden="true"><AttendanceIcon withCheck /></span>
    </button>
    {open && sheet && <TeacherAttendanceModal key={sessionId} sheet={sheet} receivedAt={query.dataUpdatedAt}
      className={className} onClose={() => setOpen(false)} onReload={() => query.refetch()} />}
  </>;
}

function StudentAttendanceMetaCard({ sessionId }: { sessionId: string }) {
  const query = useMyAttendance(sessionId);
  const data = query.data;
  const now = useAttendanceNow(data?.serverNow, query.dataUpdatedAt);
  const label = query.isPending ? 'Điểm danh: Đang tải'
    : query.error ? 'Điểm danh: Lỗi tải'
      : data?.lockReason === 'Cancelled' ? 'Điểm danh: Buổi học nghỉ'
        : data && !data.isInRoster ? 'Điểm danh: Không có trong lớp'
          : data && now < Date.parse(data.startDateTime) ? 'Điểm danh: Chưa đến giờ'
            : `Điểm danh: ${attendanceLabel(data?.status ?? null)}`;

  if (query.error) {
    return <button type="button" className="sd-meta-chip sd-meta-chip--attend sd-meta-chip--attend-action"
      title="Không tải được kết quả điểm danh" aria-label="Tải lại điểm danh"
      onClick={() => void query.refetch()}>
      <span className="sd-ic sd-ic-violet" aria-hidden="true"><AttendanceIcon /></span>
      <span className="sd-attend-label">{label}</span>
    </button>;
  }

  return <AttendanceChip label={label} />;
}

export function SessionAttendanceMetaCard({ sessionId, className, isTeacher }: Props) {
  return isTeacher ? <TeacherAttendanceMetaCard sessionId={sessionId} className={className} />
    : <StudentAttendanceMetaCard sessionId={sessionId} />;
}
