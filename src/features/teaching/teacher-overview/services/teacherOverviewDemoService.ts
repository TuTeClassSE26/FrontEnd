import type { TeacherOverviewData } from '../types/teacher-overview.types';

// Temporary UI data. Replace this module with the Teacher Overview API service once BE publishes its contract.
const teacherOverviewDemoData: TeacherOverviewData = {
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
};

export const teacherOverviewDemoService = {
  getData: (): TeacherOverviewData => teacherOverviewDemoData,
};
