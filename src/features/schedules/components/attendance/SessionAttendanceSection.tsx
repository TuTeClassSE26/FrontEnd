import { useState } from 'react';
import { Alert, Button, Spin } from 'antd';
import { useAttendanceNow, useSessionAttendance } from '../../hooks/useSessionAttendance';
import { TeacherAttendanceModal } from './TeacherAttendanceModal';
import { attendanceDate, attendanceLockText } from './attendance.utils';
import './attendance.css';

export function SessionAttendanceSection({ sessionId, className }: { sessionId: string; className: string }) {
  const query = useSessionAttendance(sessionId);
  const [open, setOpen] = useState(false);
  const sheet = query.data;
  const now = useAttendanceNow(sheet?.serverNow, query.dataUpdatedAt);
  const reason = sheet && now >= Date.parse(sheet.editableUntil) ? 'Expired'
    : sheet && !sheet.hasOpened && now >= Date.parse(sheet.endDateTime) ? 'NeverOpened' : sheet?.lockReason ?? null;
  const canEdit = sheet?.canEdit && !reason;
  return <section className="sd-section attendance-section">
    <h3>Điểm danh</h3>
    {query.isPending ? <Spin aria-label="Đang tải điểm danh" /> : query.error ? <Alert type="error"
      title="Không tải được điểm danh." action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />
      : sheet && <>
        <p>{canEdit ? `Có thể sửa đến ${attendanceDate(sheet.editableUntil)}` : attendanceLockText(reason)}</p>
        {(canEdit || sheet.hasOpened) && <Button type="primary" onClick={() => setOpen(true)}>
          {canEdit ? sheet.hasOpened ? 'Sửa điểm danh' : 'Điểm danh' : 'Xem điểm danh'}
        </Button>}
      </>}
    {open && sheet && <TeacherAttendanceModal key={sessionId} sheet={sheet} receivedAt={query.dataUpdatedAt}
      className={className} onClose={() => setOpen(false)} onReload={() => query.refetch()} />}
  </section>;
}
