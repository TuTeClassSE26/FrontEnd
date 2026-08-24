import {
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  StopOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { Button, Dropdown, type MenuProps } from 'antd';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

interface SessionActionMenuProps {
  onEdit?: () => void;
  onDelete?: () => void | Promise<void>;
  onMarkCancelled?: () => void;
  onRestore?: () => void;
  triggerClassName?: string;
  triggerAriaLabel?: string;
}

export function SessionActionMenu({
  onEdit,
  onDelete,
  onMarkCancelled,
  onRestore,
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

  const items: MenuProps['items'] = [
    ...(onEdit ? [{
      key: 'edit',
      icon: <EditOutlined />,
      label: 'Sửa lịch',
      onClick: ({ domEvent }: { domEvent: { stopPropagation: () => void } }) => {
        domEvent.stopPropagation();
        onEdit();
      },
    }] : []),
    ...(onMarkCancelled ? [{
      key: 'cancel-session',
      icon: <StopOutlined />,
      danger: true,
      label: 'Đánh dấu nghỉ',
      onClick: ({ domEvent }: { domEvent: { stopPropagation: () => void } }) => {
        domEvent.stopPropagation();
        onMarkCancelled();
      },
    }] : []),
    ...(onRestore ? [{
      key: 'restore-session',
      icon: <UndoOutlined />,
      label: 'Khôi phục buổi học',
      onClick: ({ domEvent }: { domEvent: { stopPropagation: () => void } }) => {
        domEvent.stopPropagation();
        onRestore();
      },
    }] : []),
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
  ];

  return (
    <Dropdown
      trigger={['click']}
      menu={{ items }}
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

