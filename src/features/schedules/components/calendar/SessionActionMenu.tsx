import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

interface SessionActionMenuProps {
  onEdit: () => void;
  onDelete?: () => void | Promise<void>;
  triggerClassName?: string;
  triggerAriaLabel?: string;
}

export function SessionActionMenu({
  onEdit,
  onDelete,
  triggerClassName = 'teacher-schedule-card__menu-btn',
  triggerAriaLabel = 'Thao tác buổi học',
}: SessionActionMenuProps) {
  function handleDeleteClick() {
    void confirmDialog({
      type: 'danger',
      title: 'Xóa buổi học',
      content:
        'Bạn có chắc chắn muốn xóa buổi học này không? Hành động này sẽ xóa hẳn buổi học khỏi lịch và không thể hoàn tác.',
      confirmText: 'Xóa buổi học',
      cancelText: 'Hủy',
      onConfirm() {
        return onDelete?.();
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
            onClick: ({ domEvent }: { domEvent: { stopPropagation: () => void } }) => {
              domEvent.stopPropagation();
              onEdit();
            },
          },
          ...(onDelete ? [{
            key: 'delete',
            icon: <DeleteOutlined />,
            danger: true,
            label: 'Xóa buổi',
            onClick: ({ domEvent }: { domEvent: { stopPropagation: () => void } }) => {
              domEvent.stopPropagation();
              handleDeleteClick();
            },
          }] : []),
        ],
      }}
    >
      <Button
        type="text"
        size="small"
        className={triggerClassName}
        icon={<MoreOutlined />}
        onClick={(event) => event.stopPropagation()}
        aria-label={triggerAriaLabel}
      />
    </Dropdown>
  );
}

