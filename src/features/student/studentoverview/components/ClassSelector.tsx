import React, { useEffect, useState } from 'react';
import { DownOutlined, FilterOutlined, PlusOutlined } from '@ant-design/icons';
import type { StudentClass } from '../types';
import '../../../teaching/teacher-classes/components/teacherClassFilter.css';

interface ClassSelectorProps {
  classes: StudentClass[];
  selectedClassId?: string | null;
  onSelectClass: (classId: string) => void;
  onJoinClass: () => void;
  onStatusFilterChange?: (status: ClassStatusFilter) => void;
}

type ClassStatusFilter = 'All' | 'Active' | 'Completed';

const filterLabels = {
  All: 'Tất cả lớp',
  Active: 'Đang hoạt động',
  Completed: 'Đã hoàn thành',
} as const;

const emptyMessages = {
  All: 'Bạn chưa tham gia lớp nào.',
  Active: 'Không có lớp nào đang hoạt động.',
  Completed: 'Chưa có lớp nào đã hoàn thành.',
} as const;

export const ClassSelector: React.FC<ClassSelectorProps> = ({
  classes,
  selectedClassId,
  onSelectClass,
  onJoinClass,
  onStatusFilterChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ClassStatusFilter>('All');
  const activeClass = classes.find((c) => c.classId === selectedClassId) || classes[0];
  const currentClassName = activeClass?.className || 'Toán 9A';

  const cycleStatusFilter = () => {
    const next = statusFilter === 'All' ? 'Active' : statusFilter === 'Active' ? 'Completed' : 'All';
    setStatusFilter(next);
    onStatusFilterChange?.(next);
  };

  const displayedClasses = classes.filter((item) => {
    if (statusFilter === 'All') return true;
    const itemStatus = item.status || item.enrollmentStatus || 'Active';
    return itemStatus.trim().toLowerCase() === statusFilter.toLowerCase();
  });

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
        <button
          type="button"
          className="teacher-overview-class-filter"
          onClick={cycleStatusFilter}
          aria-label={`Lọc lớp: ${filterLabels[statusFilter]}`}
        >
          <FilterOutlined /> {filterLabels[statusFilter]}
        </button>
        <div className="student-class-drawer__list">
          {displayedClasses.length === 0 ? (
            <div className="teacher-overview-class-filter-state">
              {emptyMessages[statusFilter]}
            </div>
          ) : (
            displayedClasses.map((item, index) => <button key={item.classId} type="button" className={`student-class-drawer__card student-class-drawer__card--${index % 4} ${item.classId === activeClass?.classId ? 'is-selected' : ''}`} onClick={() => { onSelectClass(item.classId); setIsOpen(false); }}>
              <span className="student-class-drawer__pin" />
              <strong>{item.className}</strong>
              <span>{item.subjectName ? `${item.subjectName}${item.gradeLevel ? ` · Lớp ${item.gradeLevel}` : ''}` : item.gradeLevel ? `Lớp ${item.gradeLevel}` : 'Thông tin lớp đang cập nhật'}</span>
              <small>{item.teacherDisplayName ?? 'Giáo viên đang cập nhật'}</small>
            </button>)
          )}
          <button type="button" className="student-class-drawer__join" onClick={() => { setIsOpen(false); onJoinClass(); }}><PlusOutlined /> Tham gia lớp</button>
        </div>
      </aside>
    </>;
};
