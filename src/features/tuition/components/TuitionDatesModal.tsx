import { Alert, Button, DatePicker, Input, Modal, Spin } from 'antd'
import dayjs from 'dayjs'
import { money } from '../utils/tuitionPresentation'
import { useTuitionDates } from '../hooks/useTuitionDates'

export function TuitionDatesModal({ classId, student, onClose }: { classId: string; student: { studentId: string; studentName: string } | null; onClose: () => void }) {
  const { startDate, setStart, endDate, setEnd, reason, setReason, busy, preview, setPreview, error, submit } = useTuitionDates(classId, student, onClose)
  return <Modal open={!!student} title={`Ngày tính học phí · ${student?.studentName ?? ''}`} centered className="tuition-modal"
    styles={{ body: { maxHeight: 'calc(100dvh - 180px)', overflowY: 'auto' } }} onCancel={onClose}
    footer={<><Button onClick={onClose}>Hủy</Button><Button disabled={!startDate || !reason.trim()} loading={busy} onClick={() => void submit(false)}>Xem trước</Button>
      <Button type="primary" disabled={!preview} loading={busy} onClick={() => void submit(true)}>Lưu điều chỉnh</Button></>}>
    <Spin spinning={busy}><div className="tuition-date-fields">
      <label>Ngày bắt đầu học thực tế<DatePicker value={startDate ? dayjs(startDate) : null} format="DD/MM/YYYY" allowClear={false}
        onChange={value => { setStart(value?.format('YYYY-MM-DD') ?? ''); setPreview(null) }} /></label>
      <label>Ngày học cuối cùng (nếu có)<DatePicker value={endDate ? dayjs(endDate) : null} format="DD/MM/YYYY"
        onChange={value => { setEnd(value?.format('YYYY-MM-DD') ?? null); setPreview(null) }} /></label>
      <label>Lý do<Input.TextArea value={reason} maxLength={1000} onChange={e => { setReason(e.target.value); setPreview(null) }} /></label>
      <Alert type="info" title="Tính cả ngày bắt đầu và ngày cuối theo giờ Việt Nam. Vắng vẫn tính; buổi hủy không tính. Khoản đã thanh toán bị khóa." />
      {error && <Alert type="error" title={error} />}
      {preview && <div>{preview.invoices.length ? preview.invoices.map(i => <p key={i.invoiceId}>
        {money(i.before)} → {money(i.after)} · Thêm {i.addedSessions}, bỏ {i.removedSessions} buổi
      </p>) : <p>Không thay đổi khoản đã có. Kỳ chưa phát hành sẽ được tính lại theo ngày mới.</p>}</div>}
    </div></Spin>
  </Modal>
}
