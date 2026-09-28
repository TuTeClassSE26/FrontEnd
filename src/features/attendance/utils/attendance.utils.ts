export const attendanceLabel = (status: string | null) => status === 'Present' ? 'Có mặt' : status === 'Absent' ? 'Vắng' : 'Chưa điểm danh';
export function attendanceLockText(reason: string | null) {
  switch (reason) {
    case 'NotStarted': return 'Điểm danh mở khi buổi học bắt đầu.';
    case 'NeverOpened': return 'Hệ thống đang lưu điểm danh Có mặt cho buổi học đã kết thúc.';
    case 'Cancelled': return 'Buổi học đã hủy — không áp dụng điểm danh.';
    case 'Completed': return 'Buổi học đã hoàn tất.';
    default: return '';
  }
}
