import type { TeachingWindowFormData } from '../types/teaching-window.types';

export const DEFAULT_TEACHING_WINDOW: TeachingWindowFormData = {
  start: '07:00',
  end: '21:00',
};

function toMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours <= 23 && minutes <= 59 ? hours * 60 + minutes : null;
}

// Dùng trước PUT để chỉ gửi khung giờ Việt Nam hợp lệ lên Backend.
export function validateTeachingWindow(window: TeachingWindowFormData): string | null {
  const start = toMinutes(window.start);
  const end = toMinutes(window.end);
  if (start === null || end === null) return 'Vui lòng chọn giờ theo định dạng HH:mm.';
  if (start >= end) return 'Giờ kết thúc phải sau giờ bắt đầu.';
  return null;
}
