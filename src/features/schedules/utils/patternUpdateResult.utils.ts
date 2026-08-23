import type { UpdatePatternResultDto } from '../types/schedule.types';

export function formatPatternUpdateSuccess(result: UpdatePatternResultDto): string {
  const parts = [
    result.updatedCount > 0 && `Đã cập nhật ${result.updatedCount} buổi`,
    result.createdCount > 0 && `tạo ${result.createdCount} buổi mới`,
    result.deletedCount > 0 && `loại bỏ ${result.deletedCount} buổi`,
    result.keptCount > 0 && `${result.keptCount} buổi được giữ nguyên`,
  ].filter(Boolean);

  return parts.length > 0
    ? `${parts.join('. ')}.`
    : result.message?.trim() || 'Đã cập nhật lịch lặp.';
}
