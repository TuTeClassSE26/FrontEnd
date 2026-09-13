import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useTeacherAntiCheatReport, useTeacherAttemptViolations } from '../../../hooks/teacher/useTeacherAntiCheatReport'
import type { TeacherAntiCheatAttempt } from '../../../types/teacherAntiCheat.types'
import { TeacherAntiCheatReportScreen } from './TeacherAntiCheatReportScreen'
export function TeacherAntiCheatReportContainer({ assignmentId }: { assignmentId: string }) {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<TeacherAntiCheatAttempt | null>(null)
  const [historyPage, setHistoryPage] = useState(1)
  const report = useTeacherAntiCheatReport(assignmentId, page)
  const history = useTeacherAttemptViolations(assignmentId, selected?.attemptId ?? '', historyPage)
  return <TeacherAntiCheatReportScreen data={report.data} loading={report.isFetching}
    error={report.isError ? getApiErrorMessage(report.error, 'Không thể tải báo cáo.') : null}
    page={page} onPage={setPage} onRefresh={() => { void report.refetch(); if (selected) void history.refetch() }}
    selected={selected} onSelect={row => { setSelected(row); setHistoryPage(1) }}
    history={history.data} historyLoading={history.isFetching}
    historyError={history.isError ? getApiErrorMessage(history.error, 'Không thể tải lịch sử.') : null}
    historyPage={historyPage} onHistoryPage={setHistoryPage} />
}
