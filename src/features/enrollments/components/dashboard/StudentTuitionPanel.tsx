import { Select, Table } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { studentTuitionClasses, studentTuitionInvoices, type StudentTuitionStatus } from '@/features/tuition/mocks/studentTuition.mock'

const statusLabels: Record<StudentTuitionStatus, string> = {
  paid: 'Đã đóng',
  unpaid: 'Chưa đóng',
  overdue: 'Quá hạn',
}
const listPagination = { defaultPageSize: 10, showSizeChanger: true, pageSizeOptions: [5, 10, 15, 20] }

function money(value: number) {
  return value.toLocaleString('vi-VN')
}

export function StudentTuitionPanel() {
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState<'' | StudentTuitionStatus>('')
  const scoped = useMemo(() => studentTuitionInvoices.filter(item => !classId || item.classId === classId), [classId])
  const rows = useMemo(() => scoped
    .filter(item => !status || item.status === status)
    .sort((a, b) => b.year - a.year || b.month - a.month), [scoped, status])
  const paid = scoped.filter(item => item.status === 'paid').reduce((sum, item) => sum + item.amount, 0)
  const unpaid = scoped
    .filter(item => item.status !== 'paid')
    .sort((a, b) => b.year - a.year || b.month - a.month || a.className.localeCompare(b.className, 'vi'))
  const paidByMonth = useMemo(() => {
    const totals = new Map<string, number>()
    for (const item of scoped) {
      const key = `${item.year}-${String(item.month).padStart(2, '0')}`
      totals.set(key, (totals.get(key) ?? 0) + (item.status === 'paid' ? item.amount : 0))
    }
    return [...totals.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, amount]) => {
        const [year, month] = key.split('-')
        return { label: `${month}/${year}`, amount }
      })
  }, [scoped])

  return (
    <>
      <section className="student-tuition-summary">
        <section className="student-dashboard-cards">
          <article><small>Đã đóng</small><strong>{money(paid)}</strong><p>Các kỳ đã thanh toán</p></article>
        </section>
        <section className="student-dashboard-panel student-tuition-unpaid">
          <h2>Lớp chưa đóng</h2>
          {unpaid.length === 0 ? <p>Không có lớp chưa đóng</p> : (
            <ul>
              {unpaid.map(item => (
                <li key={item.id}>
                  <span>{item.className}</span>
                  <b>{String(item.month).padStart(2, '0')}/{item.year}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="student-dashboard-panel student-tuition-chart">
          <h2>Học phí đã nộp theo tháng</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={paidByMonth} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fill: '#526d8d', fontSize: 12 }} />
              <YAxis width={72} tick={{ fill: '#526d8d', fontSize: 12 }} tickFormatter={value => Number(value).toLocaleString('vi-VN')} />
              <Tooltip formatter={value => [Number(value).toLocaleString('vi-VN'), 'Đã nộp']} />
              <Bar dataKey="amount" name="Đã nộp" fill="#ea580c" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </section>
      <section className="student-dashboard-table">
        <div className="student-dashboard-panel__head">
          <h2>Hóa đơn</h2>
          <div className="student-dashboard-filters">
            <Select
              value={classId}
              onChange={setClassId}
              aria-label="Chọn lớp"
              options={[{ value: '', label: 'Tất cả lớp' }, ...studentTuitionClasses.map(item => ({ value: item.classId, label: item.className }))]}
            />
            <Select
              value={status}
              onChange={setStatus}
              aria-label="Trạng thái học phí"
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                { value: 'paid', label: 'Đã đóng' },
                { value: 'unpaid', label: 'Chưa đóng' },
                { value: 'overdue', label: 'Quá hạn' },
              ]}
            />
          </div>
        </div>
        <Table
          rowKey="id"
          pagination={listPagination}
          dataSource={rows}
          locale={{ emptyText: 'Chưa có hóa đơn' }}
          columns={[
            { title: 'Lớp', dataIndex: 'className', align: 'center' },
            { title: 'Kỳ', align: 'center', render: (_, row) => `${String(row.month).padStart(2, '0')}/${row.year}` },
            { title: 'Số tiền', dataIndex: 'amount', align: 'center', render: (value: number) => money(value) },
            { title: 'Hạn nộp', dataIndex: 'dueDate', align: 'center', render: (value: string) => dayjs(value).format('DD/MM/YYYY') },
            { title: 'Trạng thái', dataIndex: 'status', align: 'center', render: (value: StudentTuitionStatus) => statusLabels[value] },
          ]}
        />
      </section>
    </>
  )
}
