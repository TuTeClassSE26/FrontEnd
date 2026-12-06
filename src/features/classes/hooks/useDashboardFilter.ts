import { useEffect, useMemo, useState } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import type { SessionStatsMode } from '../utils/sessionStatsRange'
import {
  DASHBOARD_FILTER_STORAGE_KEY,
  defaultDashboardFilter,
  hasDashboardFilterParams,
  parseDashboardFilter,
  serializeDashboardFilter,
  type DashboardFilterState,
} from '../utils/dashboardFilter'

function readStored() {
  try {
    return window.sessionStorage.getItem(DASHBOARD_FILTER_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStored(value: string) {
  try {
    if (value) window.sessionStorage.setItem(DASHBOARD_FILTER_STORAGE_KEY, value)
    else window.sessionStorage.removeItem(DASHBOARD_FILTER_STORAGE_KEY)
  } catch {
    // sessionStorage bị chặn: vẫn giữ lọc qua URL.
  }
}

/**
 * Bộ lọc của dashboard, giữ trong URL (thay thế, không thêm lịch sử) và sessionStorage của tab:
 * bấm sang trang khác rồi Back, hay quay lại từ menu, đều giữ nguyên kỳ và lớp đang chọn.
 */
export function useDashboardFilter() {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const onDashboard = pathname === ROUTES.teacherDashboard
  const [filter, setFilter] = useState<DashboardFilterState>(() => {
    const today = dayjs()
    if (hasDashboardFilterParams(params)) return parseDashboardFilter(params, today)
    const stored = readStored()
    return stored ? parseDashboardFilter(new URLSearchParams(stored), today) : defaultDashboardFilter(today)
  })

  useEffect(() => {
    // Chỉ ghi khi đang ở dashboard: không đụng vào query của trang vừa điều hướng sang.
    if (!onDashboard) return
    const next = serializeDashboardFilter(filter, dayjs())
    writeStored(next.toString())
    setParams(current => {
      const merged = new URLSearchParams(current)
      for (const key of ['mode', 'at', 'from', 'to', 'classId']) merged.delete(key)
      next.forEach((value, key) => merged.set(key, value))
      return merged.toString() === current.toString() ? current : merged
    }, { replace: true })
  }, [filter, onDashboard, setParams])

  const setters = useMemo(() => ({
    setMode: (mode: SessionStatsMode) => setFilter(current => ({ ...current, mode })),
    setAnchor: (anchor: Dayjs) => setFilter(current => ({ ...current, anchor })),
    setCustom: (custom: [Dayjs, Dayjs]) => setFilter(current => ({ ...current, custom })),
    setClassId: (classId: string | null) => setFilter(current => ({ ...current, classId })),
    /** Đổi kỳ và khoảng tùy chọn cùng lúc (khi chuyển sang "Tùy chọn" từ kỳ đang xem). */
    setModeWithCustom: (mode: SessionStatsMode, custom: [Dayjs, Dayjs]) => setFilter(current => ({ ...current, mode, custom })),
  }), [])

  return { ...filter, ...setters }
}
