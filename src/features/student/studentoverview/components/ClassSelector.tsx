import React from 'react';
import { Dropdown, type MenuProps } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import type { StudentClass } from '../types';

interface ClassSelectorProps {
  classes: StudentClass[];
  selectedClassId?: string | null;
  onSelectClass: (classId: string) => void;
}

export const ClassSelector: React.FC<ClassSelectorProps> = ({
  classes,
  selectedClassId,
  onSelectClass,
}) => {
  const activeClass = classes.find((c) => c.classId === selectedClassId) || classes[0];
  const currentClassName = activeClass?.className || 'Toán 9A';

  const menuItems: MenuProps['items'] = classes.map((cls) => ({
    key: cls.classId,
    label: cls.className,
    onClick: () => onSelectClass(cls.classId),
  }));

  if (classes.length === 0) {
    return (
      <span className="student-page-title-class-trigger">
        <span className="student-class-name-orange">{currentClassName}</span>
      </span>
    );
  }

  return (
    <Dropdown
      menu={{
        items: menuItems,
        selectedKeys: [activeClass?.classId || ''],
      }}
      trigger={['click']}
      overlayClassName="student-class-dropdown-menu"
    >
      <span className="student-page-title-class-trigger">
        <span className="student-class-name-orange">{currentClassName}</span>
        <span className="student-title-chev-box">
          <DownOutlined className="student-title-chev" />
        </span>
      </span>
    </Dropdown>
  );
};
