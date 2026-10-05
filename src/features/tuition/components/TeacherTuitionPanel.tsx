import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, DatePicker, Input, Modal, Popconfirm, Segmented, Select, Spin, Table, message } from 'antd'
import { BarChartOutlined, CalendarOutlined, CheckOutlined, CloseOutlined, DollarOutlined, SearchOutlined } from '@ant-design/icons'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dayjs from 'dayjs'

import { useClassSettingsQuery } from '@/features/classes/hooks/useClassSettingsQueries'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'

import { tuitionApi } from '../api/tuition.api'
import { useTuition } from '../hooks/useTuition'
import type { TuitionInvoice } from '../types/tuition.types'
import { money, periodLabel, TuitionStatus } from './TuitionDisplay'
import '../tuition.css'

export function TeacherTuitionPanel({ classId }: { classId: string }) {
  const { query, action } = useTuition(classId)
  const settings = useClassSettingsQuery(classId)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [chartMode, setChartMode] = useState('Tháng')
  const [chartDate, setChartDate] = useState(dayjs())
  const [details, setDetails] = useState<TuitionInvoice | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  useEffect(() => { setDetails(null); setSearch(''); setStatus('All') }, [classId])
  const invoices = query.data ?? []
  const filtered = invoices.filter(i => i.studentName.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')) &&
    (status === 'All' || (status === 'Overdue' ? i.isOverdue && i.status !== 'Pending' : i.status === status)))
  const chart = useMemo(() => {
    const records = invoices.flatMap(i => i.payments.filter(p => p.status === 'Confirmed' && p.reviewedAt).map(p => ({ amount: i.amount, date: dayjs(p.reviewedAt) })))
    const start = chartMode === 'Năm' ? chartDate.startOf('year').subtract(4, 'year') : chartMode === 'Tuần' ? chartDate.startOf('week') : chartDate.startOf('year')
    const length = chartMode === 'Năm' ? 5 : chartMode === 'Tuần' ? 7 : 12
    const unit = chartMode === 'Năm' ? 'year' : chartMode === 'Tuần' ? 'day' : 'month'
    return Array.from({ length }, (_, index) => {
      const point = start.add(index, unit)
      return { name: point.format(unit === 'year' ? 'YYYY' : unit === 'day' ? 'DD/MM' : '[Tháng] M'),
        amount: records.filter(r => r.date.isSame(point, unit)).reduce((sum, r) => sum + r.amount, 0) }
    })
  }, [invoices, chartMode, chartDate])
  async function run(invoice: TuitionInvoice, next: 'received' | 'not-received' | 'cash') {
    try { await action.mutateAsync({ invoiceId: invoice.invoiceId, action: next }); message.success(next === 'not-received' ? 'Đã cập nhật chưa nhận tiền.' : 'Đã ghi nhận học phí.') }
    catch (error) { message.error(getApiErrorMessage(error, 'Không thể cập nhật khoản thu.')) }
  }

  async function handleSyncTuition() {
    try {
      setIsSyncing(true)
      const targetMonth = invoices[0]?.month ?? (dayjs().month() + 1)
      const targetYear = invoices[0]?.year ?? dayjs().year()
      const res = await tuitionApi.close(classId, { month: targetMonth, year: targetYear })
      if (res.created > 0) {
        message.success(`Đã phát sinh ${res.created} khoản thu học phí mới cho học viên trong lớp.`)
      } else {
        message.info('Tất cả học viên trong lớp đã có khoản thu học phí cho kỳ này.')
      }
      await query.refetch()
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status
      if (status === 404) {
        message.error('Không tìm thấy thông tin lớp hoặc tính năng tạo học phí tự động cho lớp này chưa hỗ trợ.')
      } else {
        message.error(
          getApiErrorMessage(error, 'Không thể cập nhật khoản thu học phí.', {
            'Tuition.NoBankConfigured': 'Vui lòng cài đặt thông tin ngân hàng trong Hồ sơ cá nhân trước khi phát sinh học phí.',
            'ClassFee.FreeNotAllowed': 'Lớp học miễn phí nên không thể tạo khoản thu.',
            'Tuition.NoStudents': 'Lớp chưa có học viên chính thức nào.',
          })
        )
      }
    } finally {
      setIsSyncing(false)
    }
  }

  if (query.isLoading) return <div className="tuition-state"><Spin /> Đang tải học phí...</div>
  if (query.isError) return <Alert type="error" showIcon title="Không thể tải học phí" action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />

  return <div className="tuition-dashboard">
    <section className="tuition-summary">
      <div><small>Đã thu</small><strong>{money(invoices.filter(i => i.status === 'Paid').reduce((sum, i) => sum + i.amount, 0))}</strong></div>
      <div><small>Chờ xác nhận</small><strong>{invoices.filter(i => i.status === 'Pending').length} khoản</strong></div>
      <div><small>Chưa thu</small><strong>{money(invoices.filter(i => i.status !== 'Paid').reduce((sum, i) => sum + i.amount, 0))}</strong></div>
    </section>
    <section className="tuition-card">
      <header><div className="tuition-card-heading"><span><BarChartOutlined /></span><div><h2>Biểu đồ học phí</h2><p>Doanh thu đã được giáo viên xác nhận</p></div></div>
        <div className="tuition-toolbar"><DatePicker picker={chartMode === 'Tuần' ? 'date' : 'year'} value={chartDate} onChange={v => v && setChartDate(v)} allowClear={false} /><Segmented options={['Tuần', 'Tháng', 'Năm']} value={chartMode} onChange={setChartMode} /></div>
      </header>
      <div className="tuition-chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart} margin={{ top: 20, right: 20, left: 10, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="name"
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis
              width={70}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => {
                if (v === 0) return '0đ'
                if (Math.abs(v) >= 1000000) return `${(v / 1000000).toLocaleString('vi-VN')} tr`
                if (Math.abs(v) >= 1000) return `${(v / 1000).toLocaleString('vi-VN')}k`
                return `${v.toLocaleString('vi-VN')}đ`
              }}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 101, 23, 0.06)' }}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 8px 24px rgba(7, 61, 123, 0.12)',
                padding: '10px 14px',
              }}
              formatter={(value: any) => [money(Number(value || 0)), 'Đã thu']}
              labelStyle={{ color: '#073d7b', fontWeight: 700, marginBottom: 4 }}
            />
            <Bar dataKey="amount" name="Đã thu" fill="#ff6517" radius={[8, 8, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
    <section className="tuition-card">
      <header><div className="tuition-card-heading"><span><CalendarOutlined /></span><div><h2>Bảng quản lý học phí</h2><p>Học phí tự động theo tháng/kỳ · Theo dõi và xác nhận tiền đã nhận</p></div></div>
        <div className="tuition-toolbar">
          <Button type="primary" loading={isSyncing} onClick={handleSyncTuition}>Cập nhật học phí kỳ này</Button>
          <Input prefix={<SearchOutlined />} placeholder="Tìm kiếm học viên..." value={search} onChange={e => setSearch(e.target.value)} />
          <Select value={status} onChange={setStatus} options={[{ value: 'All', label: 'Tất cả' }, { value: 'Unpaid', label: 'Chưa nộp' }, { value: 'Pending', label: 'Chờ xác nhận' }, { value: 'Paid', label: 'Đã nộp' }, { value: 'Overdue', label: 'Quá hạn' }]} />
        </div>
      </header>
      {settings.data?.feeType === 'Free' && <Alert type="info" title="Lớp miễn phí, không phát sinh khoản thu." />}
      <Table<TuitionInvoice> rowKey="invoiceId" dataSource={filtered} scroll={{ x: 1000 }} pagination={{ pageSize: 10, hideOnSinglePage: true }} locale={{ emptyText: 'Chưa có khoản học phí trong lớp.' }} columns={[
        { title: 'STT', width: 55, render: (_, invoice) => filtered.findIndex(i => i.invoiceId === invoice.invoiceId) + 1 },
        { title: 'Họ tên', dataIndex: 'studentName' }, { title: 'Khoản thu', render: (_, i) => periodLabel(i) },
        { title: 'Số tiền', render: (_, i) => money(i.amount) }, { title: 'Hạn thanh toán', render: (_, i) => dayjs(i.dueDate).format('DD/MM/YYYY') },
        { title: 'Trạng thái', render: (_, i) => <TuitionStatus invoice={i} /> },
        { title: 'Thao tác', render: (_, i) => <div className="tuition-row-actions">
          {i.status === 'Pending' ? <>
            <Popconfirm title="Xác nhận đã nhận đủ tiền chuyển khoản?" onConfirm={() => run(i, 'received')} okText="Đã nhận" cancelText="Hủy"><Button size="small" type="primary" icon={<CheckOutlined />} disabled={action.isPending}>Đã nhận</Button></Popconfirm>
            <Popconfirm title="Bạn chưa nhận khoản chuyển này?" onConfirm={() => run(i, 'not-received')} okText="Chưa nhận" cancelText="Hủy"><Button size="small" danger icon={<CloseOutlined />} disabled={action.isPending}>Chưa nhận</Button></Popconfirm>
          </> : i.status === 'Unpaid' ? <Popconfirm title={`Đã nhận ${money(i.amount)} tiền mặt từ ${i.studentName}?`} onConfirm={() => run(i, 'cash')} okText="Đã thu" cancelText="Hủy"><Button size="small" icon={<DollarOutlined />} disabled={action.isPending}>Thu tiền mặt</Button></Popconfirm> : null}
          <Button size="small" onClick={() => setDetails(i)}>Chi tiết</Button>
        </div> },
      ]} />
    </section>
    <Modal title="Chi tiết khoản học phí" open={Boolean(details)} onCancel={() => setDetails(null)} footer={<Button onClick={() => setDetails(null)}>Đóng</Button>}>
      {details && <><h3>{details.studentName} · {periodLabel(details)}</h3><p>{details.units} {details.feeType === 'PerSession' ? 'buổi' : 'tháng'} × {money(details.unitAmount)} = {money(details.amount)}</p><TuitionStatus invoice={details} />
        <h4>Lịch sử thanh toán</h4>{details.payments.length === 0 ? <p>Chưa có giao dịch.</p> : details.payments.map(p => <div key={p.paymentId} className="tuition-history"><b>{p.paymentMethod === 'Cash' ? 'Tiền mặt' : 'VietQR'} · {p.status === 'Confirmed' ? 'Đã nhận' : p.status === 'Rejected' ? 'Chưa nhận' : 'Chờ xác nhận'}</b><p>{dayjs(p.reportedAt).format('DD/MM/YYYY HH:mm')}{p.reviewedAt && ` · Xử lý: ${dayjs(p.reviewedAt).format('DD/MM/YYYY HH:mm')}`}</p>{p.bankAccountNumber && <p>{p.bankAccountHolderName} · {p.bankAccountNumber} · {p.transferContent}</p>}</div>)}</>}
    </Modal>
  </div>
}
