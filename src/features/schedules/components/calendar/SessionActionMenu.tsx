import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import { Button, Dropdown, Modal } from 'antd';

interface SessionActionMenuProps {
  onEdit: () => void;
  onDelete?: () => void;
}

export function SessionActionMenu({ onEdit, onDelete }: SessionActionMenuProps) {
  function handleDeleteClick() {
    Modal.confirm({
      title: 'Xóa buổi học',
      content:
        'Bạn có chắc chắn muốn xóa buổi học này không? Hành động này sẽ xóa hẳn buổi học khỏi lịch và không thể hoàn tác.',
      okText: 'Xóa buổi học',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk() {
        onDelete?.();
      },
    });
  }

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Sửa lịch',
            onClick: ({ domEvent }) => {
              domEvent.stopPropagation();
              onEdit();
            },
          },
          {
            key: 'delete',
            icon: <DeleteOutlined />,
            danger: true,
            label: 'Xóa buổi',
            onClick: ({ domEvent }) => {
              domEvent.stopPropagation();
              handleDeleteClick();
            },
          },
        ],
      }}
    >
      <Button
        type="text"
        size="small"
        className="teacher-schedule-card__menu-btn"
        icon={<MoreOutlined />}
        onClick={(event) => event.stopPropagation()}
        aria-label="Thao tác buổi học"
      />
    </Dropdown>
  );
}

