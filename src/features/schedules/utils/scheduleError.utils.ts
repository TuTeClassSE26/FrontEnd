import { getApiErrorMessage } from '@/services/api/getApiErrorMessage';

const PAST_SCHEDULE_ERROR =
  'Không thể chuyển buổi học về thời điểm đã qua. Vui lòng chọn ngày và giờ khác.';

const scheduleErrorMessages: Readonly<Record<string, string>> = {
  'Schedule.Session.InvalidStatusTransition':
    'Không thể chuyển buổi học sang trạng thái đã chọn.',
  'Schedule.Session.StatusLocked':
    'Buổi học đã kết thúc hoặc trạng thái đã bị khóa, không thể thay đổi.',
  'Schedule.Session.Overlap':
    'Không thể khôi phục vì giáo viên đã có buổi học khác trong khung giờ này.',
  'Schedule.Session.SequenceLocked':
    'Không thể thay đổi vì khoảng di chuyển có buổi đã bắt đầu hoặc đã hoàn thành.',
  'Schedule.Session.PastCannotBeScheduled': PAST_SCHEDULE_ERROR,
  'Schedule.Comment.SessionCancelled': 'Buổi học đã hủy nên không thể bình luận.',
};

const scheduleEditErrorMessages: Readonly<Record<string, string>> = {
  ...scheduleErrorMessages,
  'Schedule.Session.DurationMismatch':
    'Thời lượng buổi học không khớp với cài đặt lớp. Vui lòng chọn lại thời gian.',
  'Schedule.Session.OutsideTeachingWindow':
    'Thời gian không hợp lệ. Vui lòng chọn lại.',
  'Schedule.Session.InvalidTimeRange':
    'Thời gian kết thúc phải sau thời gian bắt đầu.',
  'Schedule.Session.Overlap':
    'Giáo viên đã có buổi học khác trong khoảng thời gian này. Lịch trên calendar chưa thay đổi. Vui lòng chọn giờ khác.',
  'Schedule.Session.SequenceLocked':
    'Không thể đổi lịch vì trong khoảng di chuyển có buổi đã bắt đầu hoặc đã hoàn thành.',
  'Schedule.Session.InvalidStatus':
    'Chỉ có thể sửa buổi học ở trạng thái Đã lên lịch.',
};

export { PAST_SCHEDULE_ERROR };

interface ScheduleErrorResponse {
  code?: string;
  title?: string;
  message?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

function getScheduleErrorMessage(
  error: unknown,
  fallbackMessage: string,
  codeMessages: Readonly<Record<string, string>>,
  joinValidationMessages = false,
): string {
  const possibleError = error as {
    isAxiosError?: boolean;
    response?: { data?: ScheduleErrorResponse };
  };

  if (possibleError.isAxiosError) {
    return getApiErrorMessage(error, fallbackMessage, codeMessages);
  }

  const data = possibleError.response?.data;
  if (!data) {
    return getApiErrorMessage(error, fallbackMessage, codeMessages);
  }

  const validationMessages = data.errors
    ? Object.values(data.errors).flat().filter(Boolean)
    : [];
  if (validationMessages.length > 0) {
    return joinValidationMessages ? validationMessages.join(' ') : validationMessages[0];
  }

  if (data.code && codeMessages[data.code]) return codeMessages[data.code];
  return data.detail ?? data.message ?? data.title ?? fallbackMessage;
}

export function getScheduleApiErrorMessage(
  error: unknown,
  fallbackMessage = 'Có lỗi xảy ra. Vui lòng thử lại.',
): string {
  return getScheduleErrorMessage(error, fallbackMessage, scheduleErrorMessages);
}

export function getScheduleEditApiErrorMessage(error: unknown): string {
  return getScheduleErrorMessage(
    error,
    'Có lỗi xảy ra. Vui lòng thử lại.',
    scheduleEditErrorMessages,
    true,
  );
}
