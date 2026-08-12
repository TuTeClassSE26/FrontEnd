import type { TeacherOverviewData } from '../types/teacher-overview.types';

// Temporary UI data. Replace this module with the Teacher Overview API service once BE publishes its contract.
const teacherOverviewDemoData: TeacherOverviewData = {
  classes: [
    { id: 'math-9a', name: 'Toán 9A', teacherName: 'Cô Lan', studentCount: 30, tone: 'amber' },
    { id: 'web-k12', name: 'Web Foundation K12', teacherName: 'Cô Lan', studentCount: 24, tone: 'blue' },
    { id: 'physics-9a', name: 'Vật lý 9A', teacherName: 'Thầy Minh', studentCount: 28, tone: 'rose' },
    { id: 'literature-9a', name: 'Ngữ văn 9A', teacherName: 'Cô Hoa', studentCount: 26, tone: 'violet' },
  ],
  kpisByClassId: {
    'math-9a': [
      { label: 'Điểm trung bình lớp', value: '8.2', detail: 'Cập nhật 12/05', badge: '+0.3', tone: 'green' },
      { label: 'Học phí đã nộp', value: '28 /30', detail: 'Còn 2 bạn chưa nộp', badge: '93%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '6 bài', detail: 'Trước buổi học tới', badge: 'Gấp', tone: 'rose' },
      { label: 'Lịch dạy tiếp theo', value: 'Thứ 5, 14:00', detail: 'Còn 2 ngày nữa', badge: 'Sắp tới', tone: 'blue' },
      { label: 'Tiến độ dạy', value: '18 /20', detail: 'Còn 2 buổi cuối kỳ', badge: '90%', tone: 'violet' },
    ],
    'web-k12': [
      { label: 'Điểm trung bình lớp', value: '8.5', detail: 'Cập nhật hôm nay', badge: '+0.2', tone: 'green' },
      { label: 'Học phí đã nộp', value: '23 /24', detail: 'Còn 1 bạn chưa nộp', badge: '96%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '4 bài', detail: 'Trước thứ Sáu', badge: 'Mới', tone: 'rose' },
      { label: 'Lịch dạy tiếp theo', value: 'Thứ 4, 19:30', detail: 'Tối nay', badge: 'Sắp tới', tone: 'blue' },
      { label: 'Tiến độ dạy', value: '10 /12', detail: 'Đang đúng kế hoạch', badge: '83%', tone: 'violet' },
    ],
    'physics-9a': [
      { label: 'Điểm trung bình lớp', value: '7.9', detail: 'Cập nhật 11/05', badge: '+0.1', tone: 'green' },
      { label: 'Học phí đã nộp', value: '25 /28', detail: 'Còn 3 bạn chưa nộp', badge: '89%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '8 bài', detail: 'Trước buổi học tới', badge: 'Gấp', tone: 'rose' },
      { label: 'Lịch dạy tiếp theo', value: 'Thứ 6, 17:30', detail: 'Còn 3 ngày nữa', badge: 'Sắp tới', tone: 'blue' },
      { label: 'Tiến độ dạy', value: '14 /18', detail: 'Cần thêm 4 buổi', badge: '78%', tone: 'violet' },
    ],
    'literature-9a': [
      { label: 'Điểm trung bình lớp', value: '8.1', detail: 'Cập nhật 10/05', badge: '+0.4', tone: 'green' },
      { label: 'Học phí đã nộp', value: '26 /26', detail: 'Đã hoàn tất tháng này', badge: '100%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '3 bài', detail: 'Hạn thứ Năm', badge: 'Mới', tone: 'rose' },
      { label: 'Lịch dạy tiếp theo', value: 'Chủ nhật, 09:00', detail: 'Cuối tuần này', badge: 'Sắp tới', tone: 'blue' },
      { label: 'Tiến độ dạy', value: '16 /18', detail: 'Còn 2 buổi cuối kỳ', badge: '89%', tone: 'violet' },
    ],
  },
  schedulesByClassId: {
    'math-9a': [
      { day: '15', weekday: 'Th 5', title: 'Toán 9A · Chương 4', detail: '14:00 – 15:30 · Phòng online 2' },
      { day: '16', weekday: 'Th 6', title: 'Họp phụ huynh', detail: '19:00 – 20:00 · Trực tuyến' },
      { day: '18', weekday: 'CN', title: 'Toán 9A · Ôn giữa kỳ', detail: '09:00 – 11:00 · Phòng online 2' },
    ],
    'web-k12': [{ day: '13', weekday: 'Th 3', title: 'Web Foundation · DOM', detail: '19:30 – 21:00 · Phòng online 1' }],
    'physics-9a': [{ day: '16', weekday: 'Th 6', title: 'Vật lý 9A · Điện học', detail: '17:30 – 19:00 · Phòng online 3' }],
    'literature-9a': [{ day: '18', weekday: 'CN', title: 'Ngữ văn 9A · Nghị luận', detail: '09:00 – 10:30 · Phòng online 2' }],
  },
  statusesByClassId: {
    'math-9a': { totalStudents: 30, learningStrong: 20, needsSupport: 7, atRisk: 3, onTimeSubmissionRate: '96%', attendanceRate: '90%' },
    'web-k12': { totalStudents: 24, learningStrong: 18, needsSupport: 5, atRisk: 1, onTimeSubmissionRate: '98%', attendanceRate: '94%' },
    'physics-9a': { totalStudents: 28, learningStrong: 16, needsSupport: 8, atRisk: 4, onTimeSubmissionRate: '89%', attendanceRate: '86%' },
    'literature-9a': { totalStudents: 26, learningStrong: 19, needsSupport: 6, atRisk: 1, onTimeSubmissionRate: '97%', attendanceRate: '92%' },
  },
  tasksByClassId: {
    'math-9a': [
      { id: 'm1', label: 'Chấm bài kiểm tra chương 3', completed: true },
      { id: 'm2', label: 'Nhắc học sinh nộp bài tập tuần 18', completed: true },
      { id: 'm3', label: 'Soạn bài luyện tập Đại số', completed: true },
      { id: 'm4', label: 'Gửi thông báo khóa ôn cho phụ huynh', completed: false, dueLabel: 'Hôm nay', tone: 'rose' },
      { id: 'm5', label: 'Chuẩn bị slide bài mới', completed: false, dueLabel: 'Thứ 5', tone: 'amber' },
    ],
    'web-k12': [{ id: 'w1', label: 'Kiểm tra project tuần 4', completed: false, dueLabel: 'Ngày mai', tone: 'amber' }],
    'physics-9a': [{ id: 'p1', label: 'Chuẩn bị thí nghiệm điện học', completed: false, dueLabel: 'Thứ 6', tone: 'blue' }],
    'literature-9a': [{ id: 'l1', label: 'Đọc bài nghị luận của học sinh', completed: true }],
  },
  notesByClassId: {
    'math-9a': ['Lớp đã cải thiện rõ rệt về bài tập hình học.', 'Cân nhắc nhắc một số bạn nộp bài đúng hạn hơn.', 'Chuẩn bị nội dung ôn tập giữa kỳ vào tuần tới.'],
    'web-k12': ['Nhóm project đang phối hợp tốt.', 'Cần dành thêm thời gian cho phần JavaScript cơ bản.'],
    'physics-9a': ['Nên gửi video minh họa bài tập về nhà.'],
    'literature-9a': ['Lớp thảo luận tích cực trong buổi gần nhất.'],
  },
};

export const teacherOverviewDemoService = {
  getData: (): TeacherOverviewData => teacherOverviewDemoData,
};
