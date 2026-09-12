import type { ViolationType } from '../types/antiCheat.types'
export const violationLabels: Record<ViolationType, string> = {
  TAB_SWITCH: 'Chuyển tab', WINDOW_BLUR: 'Mất focus cửa sổ', FULLSCREEN_EXIT: 'Thoát toàn màn hình',
  COPY_ATTEMPT: 'Sao chép', PASTE_ATTEMPT: 'Dán', CUT_ATTEMPT: 'Cắt',
  SCREENSHOT_ATTEMPT: 'Thao tác chụp màn hình', SCREEN_RECORD_ATTEMPT: 'Thao tác ghi màn hình',
}
export function formatViolationTime(value: string | null) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value)) : '—'
}
