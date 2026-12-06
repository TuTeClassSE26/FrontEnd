import dayjs, { type Dayjs } from 'dayjs'
import { customRangeFrom, sessionStatsRange, type SessionStatsMode } from './sessionStatsRange'

export interface DashboardFilterState {
  mode: SessionStatsMode
  anchor: Dayjs
  custom: [Dayjs, Dayjs]
  classId: string | null
}

/** Khóa sessionStorage giữ bộ lọc gần nhất trong tab, để quay lại dashboard từ menu vẫn giữ lọc. */
export const DASHBOARD_FILTER_STORAGE_KEY = 'tuteclass.teacherDashboard.filter'

const MODES: readonly SessionStatsMode[] = ['week', 'month', 'year', 'custom']
const FILTER_KEYS = ['mode', 'at', 'from', 'to', 'classId'] as const
const DATE = 'YYYY-MM-DD'
const CLASS_ID = /^[A-Za-z0-9-]{1,64}$/

export function defaultDashboardFilter(today: Dayjs): DashboardFilterState {
  return {
    mode: 'month',
    anchor: today,
    custom: customRangeFrom(sessionStatsRange('month', today)),
    classId: null,
  }
}

function parseDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = dayjs(value, DATE)
  return date.isValid() && date.format(DATE) === value ? date : null
}

export function hasDashboardFilterParams(params: URLSearchParams) {
  return FILTER_KEYS.some(key => params.has(key))
}

/** Đọc bộ lọc từ query string; giá trị sai bị bỏ qua và lấy mặc định. */
export function parseDashboardFilter(params: URLSearchParams, today: Dayjs): DashboardFilterState {
  const fallback = defaultDashboardFilter(today)
  const modeParam = params.get('mode') as SessionStatsMode | null
  const anchor = parseDate(params.get('at')) ?? fallback.anchor
  const from = parseDate(params.get('from'))
  const to = parseDate(params.get('to'))
  let mode: SessionStatsMode = modeParam && MODES.includes(modeParam) ? modeParam : fallback.mode
  let custom = customRangeFrom(sessionStatsRange(mode === 'custom' ? 'month' : mode, anchor))
  if (from && to) custom = from.isAfter(to) ? [to, from] : [from, to]
  else if (mode === 'custom') mode = fallback.mode
  const classParam = params.get('classId')
  return { mode, anchor, custom, classId: classParam && CLASS_ID.test(classParam) ? classParam : null }
}

/** Ghi bộ lọc ra query string; bộ lọc mặc định (tháng này, tất cả lớp) cho query rỗng. */
export function serializeDashboardFilter(filter: DashboardFilterState, today: Dayjs) {
  const params = new URLSearchParams()
  const isDefaultPeriod = filter.mode === 'month' && filter.anchor.isSame(today, 'month')
  if (!isDefaultPeriod) {
    params.set('mode', filter.mode)
    if (filter.mode === 'custom') {
      params.set('from', filter.custom[0].format(DATE))
      params.set('to', filter.custom[1].format(DATE))
    } else {
      params.set('at', filter.anchor.format(DATE))
    }
  }
  if (filter.classId) params.set('classId', filter.classId)
  return params
}
