import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';

// Bảng màu của lớp trên trang lịch. Cố ý KHÔNG có đỏ/hồng: màu đỏ dành riêng cho buổi nghỉ.
export const SCHEDULE_CLASS_TONES: ClassSwitcherTone[] = ['violet', 'amber', 'blue', 'green', 'teal', 'indigo', 'lime', 'slate'];

/**
 * Màu của một lớp, suy ra ổn định từ classId (hash) nên cùng một lớp luôn cùng một màu
 * ở lưới lịch, chú thích và bộ chọn lớp, bất kể thứ tự danh sách. Hai lớp khác nhau có
 * thể trùng màu khi số lớp nhiều hơn bảng màu.
 */
export function getScheduleClassTone(classId: string): ClassSwitcherTone {
  let hash = 0;
  for (let i = 0; i < classId.length; i += 1) {
    hash = (hash * 31 + classId.charCodeAt(i)) >>> 0;
  }
  return SCHEDULE_CLASS_TONES[hash % SCHEDULE_CLASS_TONES.length];
}
