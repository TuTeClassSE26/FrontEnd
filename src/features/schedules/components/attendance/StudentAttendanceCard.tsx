import { Alert, Button, Spin, Tag } from 'antd';
import { useAttendanceNow, useMyAttendance } from '../../hooks/useSessionAttendance';
import { attendanceDate, attendanceLabel } from './attendance.utils';
import './attendance.css';

export function StudentAttendanceCard({ sessionId }: { sessionId: string }) {
  const query = useMyAttendance(sessionId);
  const data = query.data;
  const now = useAttendanceNow(data?.serverNow, query.dataUpdatedAt);
  const final = data?.isFinal || (data && now >= Date.parse(data.editableUntil));
  return <section className="sd-section attendance-section">
    <h3>Điểm danh của bạn</h3>
    {query.isPending ? <Spin aria-label="Đang tải điểm danh" /> : query.error ? <Alert type="error"
      title="Không tải được kết quả điểm danh." action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />
      : data && (data.lockReason === 'Cancelled' ? <p>Buổi học đã hủy — không áp dụng điểm danh.</p>
      : !data.isInRoster ? <p>Bạn không thuộc danh sách điểm danh của buổi học này.</p>
      : now < Date.parse(data.startDateTime) ? <p>Chưa đến giờ điểm danh.</p>
      : <>
        <Tag color={data.status === 'Present' ? 'green' : 'default'}>{attendanceLabel(data.status)}</Tag>
        {data.checkedAt && <p>Giáo viên cập nhật lúc {attendanceDate(data.checkedAt)}</p>}
        {!data.status && <p>{now < Date.parse(data.endDateTime) ? 'Giáo viên chưa điểm danh cho bạn.' : 'Chưa có kết quả điểm danh.'}</p>}
        <p>{final ? 'Đã khóa chỉnh sửa.' : `Kết quả có thể được điều chỉnh đến ${attendanceDate(data.editableUntil)}.`}</p>
      </>)}
  </section>;
}
