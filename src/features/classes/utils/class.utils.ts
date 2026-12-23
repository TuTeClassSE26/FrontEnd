/** Lớp mặc định khi chưa chọn lớp: ưu tiên lớp đang hoạt động, hết lớp hoạt động mới lấy lớp đầu tiên. */
export function pickDefaultTeacherClass<T extends { status?: string | null }>(classes: readonly T[] | null | undefined): T | undefined {
  return classes?.find((item) => item.status === 'Active') ?? classes?.[0]
}

export function formatClassDateTime(isoString: string) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} ${hours}:${minutes}`
}

export function formatClassJoinedDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

const AVATAR_TONE_COUNT = 6

export function getAvatarTone(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % AVATAR_TONE_COUNT
}
