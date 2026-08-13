import type { TeacherOverviewData } from '../types/teacher-overview.types';

// Temporary UI data. Replace this module with the Teacher Overview API service once BE publishes its contract.
const teacherOverviewDemoData: TeacherOverviewData = {
  classes: [
    { id: 'math-9a', name: 'Toán 9A', teacherName: 'Cô Lan', studentCount: 30, pendingApprovalCount: 2, inviteCode: '9264 1880', inviteLink: 'https://tuteclass.local/join/TOAN9A-01', tone: 'amber' },
    { id: 'web-k12', name: 'Web Foundation K12', teacherName: 'Cô Lan', studentCount: 24, pendingApprovalCount: 0, inviteCode: '7348 2516', inviteLink: 'https://tuteclass.local/join/WEBK12-02', tone: 'blue' },
    { id: 'physics-9a', name: 'Vật lý 9A', teacherName: 'Thầy Minh', studentCount: 28, pendingApprovalCount: 4, inviteCode: '6182 9047', inviteLink: 'https://tuteclass.local/join/LY9A-03', tone: 'rose' },
    { id: 'literature-9a', name: 'Ngữ văn 9A', teacherName: 'Cô Hoa', studentCount: 26, pendingApprovalCount: 1, inviteCode: '4519 6732', inviteLink: 'https://tuteclass.local/join/VAN9A-04', tone: 'violet' },
  ],
  kpisByClassId: {
    'math-9a': [
      { label: 'Mã mời vào lớp', value: '9264 1880', badge: 'Chia sẻ', tone: 'green' },
      { label: 'Học phí đã nộp', value: '28 /30', badge: '93%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '6 bài', badge: 'Gấp', tone: 'rose' },
      { label: 'Tiến độ dạy', value: '18 /20', badge: '90%', tone: 'violet' },
    ],
    'web-k12': [
      { label: 'Mã mời vào lớp', value: '7348 2516', badge: 'Chia sẻ', tone: 'green' },
      { label: 'Học phí đã nộp', value: '23 /24', badge: '96%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '4 bài', badge: 'Mới', tone: 'rose' },
      { label: 'Tiến độ dạy', value: '10 /12', badge: '83%', tone: 'violet' },
    ],
    'physics-9a': [
      { label: 'Mã mời vào lớp', value: '6182 9047', badge: 'Chia sẻ', tone: 'green' },
      { label: 'Học phí đã nộp', value: '25 /28', badge: '89%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '8 bài', badge: 'Gấp', tone: 'rose' },
      { label: 'Tiến độ dạy', value: '14 /18', badge: '78%', tone: 'violet' },
    ],
    'literature-9a': [
      { label: 'Mã mời vào lớp', value: '4519 6732', badge: 'Chia sẻ', tone: 'green' },
      { label: 'Học phí đã nộp', value: '26 /26', badge: '100%', tone: 'amber' },
      { label: 'Bài cần chấm', value: '3 bài', badge: 'Mới', tone: 'rose' },
      { label: 'Tiến độ dạy', value: '16 /18', badge: '89%', tone: 'violet' },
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
