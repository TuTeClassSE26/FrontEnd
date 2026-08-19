import { Alert, Button, Input, Modal } from 'antd'
import { useEffect, useState } from 'react'
import { useJoinClass, usePreviewJoinClass } from '../../hooks/useStudentMembership'

interface Props {
  open: boolean
  onClose: () => void
  onJoined: (classId: string) => void
}

export function JoinClassModal({ open, onClose, onJoined }: Props) {
  const [invitation, setInvitation] = useState('')
  const preview = usePreviewJoinClass()
  const join = useJoinClass()

  useEffect(() => {
    if (open) return
    setInvitation('')
    preview.reset()
    join.reset()
  }, [open])

  const close = () => {
    if (!preview.isPending && !join.isPending) onClose()
  }

  const handleJoin = async () => {
    const result = await join.mutateAsync(invitation)
    if (result.enrollmentStatus === 'Active') onJoined(result.classId)
  }

  return (
    <Modal open={open} onCancel={close} title="Tham gia lớp học" footer={null} destroyOnHidden>
      <div className="student-membership-form">
        <p>Nhập mã mời hoặc đường dẫn mời do giáo viên cung cấp.</p>
        <Input value={invitation} onChange={(event) => setInvitation(event.target.value)} placeholder="Mã hoặc đường dẫn mời" disabled={preview.isPending || join.isPending} />
        {preview.error && <Alert type="error" showIcon message="Không thể kiểm tra lời mời" description={(preview.error as Error).message} />}
        {join.error && <Alert type="error" showIcon message="Không thể tham gia lớp" description={(join.error as Error).message} />}
        {preview.data && (
          <section className="student-join-preview">
            {preview.data.imageUrl && <img src={preview.data.imageUrl} alt="" />}
            <div><strong>{preview.data.className}</strong><span>{preview.data.subjectName} · {preview.data.teacherDisplayName}</span></div>
            {preview.data.status !== 'Available' && <Alert type="info" showIcon message={preview.data.status === 'Pending' ? 'Yêu cầu của bạn đang chờ duyệt.' : 'Bạn đã tham gia lớp này.'} />}
          </section>
        )}
        {join.data?.enrollmentStatus === 'Pending' && <Alert type="success" showIcon message="Đã gửi yêu cầu tham gia. Vui lòng chờ giáo viên duyệt." />}
        <div className="student-membership-actions">
          <Button onClick={close}>Đóng</Button>
          {!preview.data && <Button type="primary" disabled={!invitation.trim()} loading={preview.isPending} onClick={() => preview.mutate(invitation)}>Kiểm tra lớp</Button>}
          {preview.data?.status === 'Available' && !join.data && <Button type="primary" loading={join.isPending} onClick={() => void handleJoin()}>{preview.data.requireStudentApproval ? 'Gửi yêu cầu' : 'Tham gia'}</Button>}
        </div>
      </div>
    </Modal>
  )
}
