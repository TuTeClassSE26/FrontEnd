export const attendanceDate = (date: string) => new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
}).format(new Date(date));
export const attendanceLabel = (status: string | null) => status === 'Present' ? 'Có mặt' : status === 'Absent' ? 'Vắng' : 'Chưa điểm danh';
export function attendanceLockText(reason: string | null) {
  switch (reason) {
    case 'NotStarted': return 'Điểm danh mở khi buổi học bắt đầu.';
    case 'NeverOpened': return 'Buổi học chưa được điểm danh. Chỉ được mở điểm danh trong giờ học.';
    case 'Expired': return 'Đã hết thời gian chỉnh sửa.';
    case 'Cancelled': return 'Buổi học đã hủy — không áp dụng điểm danh.';
    case 'Completed': return 'Buổi học đã hoàn tất.';
    default: return '';
  }
}
