import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import { Button, Dropdown, Tooltip } from 'antd';

interface SessionActionMenuProps {
  onEdit: () => void;
}

export function SessionActionMenu({ onEdit }: SessionActionMenuProps) {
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
            label: (
              <Tooltip title="Chức năng xóa sẽ được bổ sung sau">
                <span>Xóa buổi</span>
              </Tooltip>
            ),
            disabled: true,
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
