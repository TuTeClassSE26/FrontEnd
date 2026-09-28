import { Button, Switch } from 'antd';
import type { AttendanceStudent, AttendanceStatus } from '../../types/attendance.types';
import { attendanceLabel } from '../../utils/attendance.utils';

interface Props {
  students: AttendanceStudent[]; draft: Record<string, AttendanceStatus>; disabled: boolean;
  onChange: (id: string, status: AttendanceStatus) => void;
}
export function AttendanceTable({ students, draft, disabled, onChange }: Props) {
  return <div className="attendance-table-scroll"><table className="attendance-table">
    <thead><tr><th scope="col">Tên học sinh</th><th scope="col">Điểm danh</th></tr></thead>
    <tbody>{students.map(student => {
      const status = draft[student.studentId];
      const label = attendanceLabel(status);
      return <tr key={student.studentId}>
        <td><strong>{student.fullName}</strong>{student.studentCode && <small>{student.studentCode}</small>}</td>
        <td><div className="attendance-control">
          <span className="attendance-switch-target"><Switch className="attendance-switch"
            checked={status === 'Present'} disabled={disabled}
            aria-label={`${student.fullName}: ${label}`}
            onChange={checked => onChange(student.studentId, checked ? 'Present' : 'Absent')} /></span>
          <span className={status === 'Present' ? 'attendance-present' : ''}>{label}</span>
        </div>{status === null && !disabled && <Button size="small" type="link"
          aria-label={`Xác nhận vắng: ${student.fullName}`}
          onClick={() => onChange(student.studentId, 'Absent')}>Xác nhận vắng</Button>}</td>
      </tr>;
    })}</tbody>
  </table></div>;
}
