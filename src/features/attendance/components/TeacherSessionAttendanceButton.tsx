import { useEffect, useState } from 'react';
import { TeacherAttendanceModal } from './attendance-taking/TeacherAttendanceModal';
import { useSessionAttendance } from '../hooks/useSessionAttendance';
import './attendance.css';

interface Props {
  sessionId: string;
  className: string;
  startsAt: string;
}

function useClock(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

export function TeacherSessionAttendanceButton({ sessionId, className, startsAt }: Props) {
  const [open, setOpen] = useState(false);
  const starts = Date.parse(startsAt);
  const now = useClock(Number.isFinite(starts) && Date.now() < starts);
  const waitingToStart = Number.isFinite(starts) && now < starts;
  if (waitingToStart) {
    return <button type="button" className="teacher-session-attendance" disabled>Điểm danh mở khi buổi học bắt đầu.</button>;
  }
  return <>
    <button type="button" className="teacher-session-attendance" onClick={() => setOpen(true)}>Điểm danh</button>
    {open ? <SessionAttendanceDialog sessionId={sessionId} className={className} onClose={() => setOpen(false)} /> : null}
  </>;
}

function SessionAttendanceDialog({ sessionId, className, onClose }: { sessionId: string; className: string; onClose: () => void }) {
  const query = useSessionAttendance(sessionId);
  if (query.isLoading) return <span className="teacher-session-attendance__state">Đang tải điểm danh…</span>;
  if (query.isError || !query.data) {
    return <button type="button" className="teacher-session-attendance" onClick={() => void query.refetch()}>Không thể tải điểm danh. Thử lại</button>;
  }
  return <TeacherAttendanceModal sheet={query.data} receivedAt={query.dataUpdatedAt} className={className}
    onClose={onClose} onReload={() => query.refetch()} />;
}
