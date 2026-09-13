import { Alert, Button, Drawer, Space, Table, Typography } from 'antd'
import type { AntiCheatPage, TeacherAntiCheatAttempt, TeacherViolation } from '../../../types/teacherAntiCheat.types'
import { formatViolationTime, violationLabels } from '../../../utils/violationLabels'
import { AttemptViolationHistory } from './AttemptViolationHistory'
interface Props {
  data?: AntiCheatPage<TeacherAntiCheatAttempt>; loading: boolean; error: string | null
  page: number; onPage: (page: number) => void; onRefresh: () => void
  selected: TeacherAntiCheatAttempt | null; onSelect: (row: TeacherAntiCheatAttempt | null) => void
  history?: AntiCheatPage<TeacherViolation>; historyLoading: boolean; historyError: string | null
  historyPage: number; onHistoryPage: (page: number) => void
}
const statuses: Record<string, string> = { InProgress: 'Đang làm', Submitted: 'Chờ chấm', Graded: 'Đã chấm', Expired: 'Hết giờ' }
export function TeacherAntiCheatReportScreen(props: Props) {
  return <main style={{ padding: 24 }}>
    <Space><Typography.Title level={2}>Báo cáo vi phạm bài thi</Typography.Title><Button onClick={props.onRefresh}>Tải lại</Button></Space>
    <Typography.Paragraph>Mỗi hành động được tính một lỗi. Mở chi tiết để xem các tín hiệu thành phần; báo cáo không tự thay đổi điểm.</Typography.Paragraph>
    {props.error ? <Alert showIcon type="error" title={props.error} /> : <Table<TeacherAntiCheatAttempt>
      rowKey="attemptId" loading={props.loading} dataSource={props.data?.items ?? []} scroll={{ x: 800 }}
      locale={{ emptyText: 'Chưa có học sinh bắt đầu bài thi.' }}
      pagination={{ current: props.page, pageSize: 20, total: props.data?.totalCount ?? 0, showSizeChanger: false, onChange: props.onPage } as any}
      columns={[
        { title: 'Học sinh', dataIndex: 'studentName' },
        { title: 'Tổng lỗi', dataIndex: 'violationCount' },
        { title: 'Theo loại', render: (_, row) => row.countsByType.map(item => `${violationLabels[item.type] ?? item.type}: ${item.count}`).join(' · ') || '—' },
        { title: 'Trạng thái', dataIndex: 'status', render: (value: string) => statuses[value] ?? value },
        { title: 'Vi phạm gần nhất', dataIndex: 'lastViolationAt', render: formatViolationTime },
        { title: 'Đã nộp lúc', dataIndex: 'submittedAt', render: formatViolationTime },
        { title: 'Lịch sử', render: (_, row) => <Button onClick={() => props.onSelect(row)}>Xem chi tiết</Button> },
      ]} />}
    <Drawer open={Boolean(props.selected)} onClose={() => props.onSelect(null)} title={props.selected?.studentName} size="large">
      <AttemptViolationHistory data={props.history} loading={props.historyLoading} error={props.historyError}
        page={props.historyPage} onPage={props.onHistoryPage} />
    </Drawer>
  </main>
}
