import { describe, expect, it } from 'vitest';
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage';
import {
  getScheduleApiErrorMessage,
  getScheduleEditApiErrorMessage,
} from '@/features/schedules/utils/scheduleError.utils';

function createApiError(data: Record<string, unknown>) {
  return {
    isAxiosError: true,
    message: 'Request failed',
    response: { data },
  };
}

describe('schedule API error messages', () => {
  it.each([
    [
      'Schedule.Session.InvalidStatusTransition',
      'Không thể chuyển buổi học sang trạng thái đã chọn.',
    ],
    [
      'Schedule.Session.StatusLocked',
      'Buổi học đã kết thúc hoặc trạng thái đã bị khóa, không thể thay đổi.',
    ],
    [
      'Schedule.Session.Overlap',
      'Không thể khôi phục vì giáo viên đã có buổi học khác trong khung giờ này.',
    ],
    [
      'Schedule.Session.SequenceLocked',
      'Không thể thay đổi vì khoảng di chuyển có buổi đã bắt đầu hoặc đã hoàn thành.',
    ],
    [
      'Schedule.Session.PastCannotBeScheduled',
      'Không thể chuyển buổi học về thời điểm đã qua. Vui lòng chọn ngày và giờ khác.',
    ],
  ])(
    'maps status-flow error %s inside the schedule feature',
    (code, expected) => {
      expect(getScheduleApiErrorMessage(createApiError({ code }))).toBe(
        expected,
      );
    },
  );

  it('keeps edit-specific overlap wording', () => {
    expect(
      getScheduleEditApiErrorMessage(
        createApiError({ code: 'Schedule.Session.Overlap' }),
      ),
    ).toBe(
      'Giáo viên đã có buổi học khác trong khoảng thời gian này. Lịch trên calendar chưa thay đổi. Vui lòng chọn giờ khác.',
    );
  });

  it('keeps the generic API helper backward compatible and supports custom mappings', () => {
    const error = createApiError({
      code: 'Feature.Custom',
      detail: 'Chi tiết từ BE',
    });

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Chi tiết từ BE');
    expect(
      getApiErrorMessage(error, 'Fallback', {
        'Feature.Custom': 'Thông báo theo feature',
      }),
    ).toBe('Thông báo theo feature');
  });
});
