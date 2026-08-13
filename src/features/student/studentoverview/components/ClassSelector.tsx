import React, { useEffect, useState } from 'react';
import { DownOutlined, PlusOutlined } from '@ant-design/icons';
import type { StudentClass } from '../types';

interface ClassSelectorProps {
  classes: StudentClass[];
  selectedClassId?: string | null;
  onSelectClass: (classId: string) => void;
  onJoinClass: () => void;
}

export const ClassSelector: React.FC<ClassSelectorProps> = ({
  classes,
  selectedClassId,
  onSelectClass,
  onJoinClass,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const activeClass = classes.find((c) => c.classId === selectedClassId) || classes[0];
  const currentClassName = activeClass?.className || 'Toán 9A';

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  if (classes.length === 0) {
    return (
      <span className="student-page-title-class-trigger">
        <span className="student-class-name-orange">{currentClassName}</span>
      </span>
    );
  }

  return <>
      <button className="student-page-title-class-trigger" type="button" onClick={() => setIsOpen(true)} aria-expanded={isOpen} aria-controls="student-class-drawer">
        <span className="student-class-name-orange">{currentClassName}</span>
        <span className="student-title-chev-box">
          <DownOutlined className="student-title-chev" />
        </span>
      </button>
      {isOpen ? <button type="button" className="student-class-drawer-overlay" aria-label="Đóng danh sách lớp" onClick={() => setIsOpen(false)} /> : null}
      <aside id="student-class-drawer" className={`student-class-drawer${isOpen ? ' is-open' : ''}`} aria-hidden={!isOpen}>
        <header><h2>Lớp của tôi</h2><button type="button" aria-label="Đóng danh sách lớp" onClick={() => setIsOpen(false)}>×</button></header>
        <div className="student-class-drawer__list">
          {classes.map((item, index) => <button key={item.classId} type="button" className={`student-class-drawer__card student-class-drawer__card--${index % 4} ${item.classId === activeClass?.classId ? 'is-selected' : ''}`} onClick={() => { onSelectClass(item.classId); setIsOpen(false); }}>
            <span className="student-class-drawer__pin" />
            <strong>{item.className}</strong>
            <span>{item.subjectName ? `${item.subjectName}${item.gradeLevel ? ` · Lớp ${item.gradeLevel}` : ''}` : item.gradeLevel ? `Lớp ${item.gradeLevel}` : 'Thông tin lớp đang cập nhật'}</span>
            <small>{item.teacherDisplayName ?? 'Giáo viên đang cập nhật'}</small>
          </button>)}
          <button type="button" className="student-class-drawer__join" onClick={() => { setIsOpen(false); onJoinClass(); }}><PlusOutlined /> Tham gia lớp</button>
        </div>
      </aside>
    </>;
};
