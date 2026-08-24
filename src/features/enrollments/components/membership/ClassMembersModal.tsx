import { Alert, Avatar, Button, List, Modal, Spin } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import { useClassMembers } from '../../hooks/useStudentMembership'

export function ClassMembersModal({ classId, open, onClose }: { classId: string | null; open: boolean; onClose: () => void }) {
  const query = useClassMembers(classId, open)
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={query.data?.className ? `Thành viên · ${query.data.className}` : 'Thành viên lớp'}
      footer={<Button onClick={onClose}>Đóng</Button>}
      centered
      className="confirm-dialog-modal"
    >
      {query.isLoading && <div className="student-membership-state"><Spin /></div>}
      {query.isError && <Alert type="error" showIcon message="Không thể tải thành viên lớp" action={<Button size="small" onClick={() => void query.refetch()}>Thử lại</Button>} />}
      {query.data && (
        <>
          <div className="student-membership-teacher"><Avatar src={query.data.teacher.avatarUrl} icon={<UserOutlined />} /><div><small>Giáo viên</small><strong>{query.data.teacher.fullName}</strong></div></div>
          <List
            header={<strong>{query.data.totalStudents} học sinh</strong>}
            dataSource={query.data.students}
            locale={{ emptyText: 'Lớp chưa có học sinh khác.' }}
            renderItem={(member) => <List.Item><List.Item.Meta avatar={<Avatar src={member.avatarUrl} icon={<UserOutlined />} />} title={member.fullName} description={`Tham gia ${new Date(member.joinedAt).toLocaleDateString('vi-VN')}`} /></List.Item>}
          />
        </>
      )}
    </Modal>
  )
}
