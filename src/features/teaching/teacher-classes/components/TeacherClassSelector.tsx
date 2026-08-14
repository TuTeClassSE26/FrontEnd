import { CloseOutlined, FilterOutlined, LoadingOutlined, PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { TeacherClassFilterController, TeacherOwnedClass } from '../types/teacher-classes.types';
import './teacherClassSelector.css';
import './teacherClassFilter.css';
import './teacherClassStatus.css';

interface TeacherClassSelectorProps {
  heading: string;
  selectedClass: TeacherOwnedClass;
  classes: TeacherOwnedClass[];
  filter?: TeacherClassFilterController;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (classId: string) => void;
}

const filterLabels = {
  All: 'Tất cả lớp',
  Active: 'Đang hoạt động',
  Completed: 'Đã hoàn thành',
} as const;

const classStatusLabels = {
  Active: 'Đang hoạt động',
  Completed: 'Đã hoàn thành',
} as const;

const emptyMessages = {
  All: 'Bạn chưa có lớp nào.',
  Active: 'Không có lớp nào đang hoạt động.',
  Completed: 'Chưa có lớp nào đã hoàn thành.',
} as const;

export function TeacherClassSelector({ heading, selectedClass, classes, filter, isOpen, onOpen, onClose, onSelect }: TeacherClassSelectorProps) {
  const displayedClasses = filter?.classes ?? classes;
  return <>
    <button className="teacher-overview-title-switch" type="button" onClick={onOpen} aria-expanded={isOpen} aria-controls="teacher-class-drawer">
      <h1>{heading} <strong>{selectedClass.className}</strong></h1>
      <span className="teacher-overview-title-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>
    </button>

    {isOpen && <button type="button" className="teacher-overview-drawer-overlay" aria-label="Đóng danh sách lớp" onClick={onClose} />}
    <aside id="teacher-class-drawer" className={`teacher-overview-drawer ${isOpen ? 'is-open' : ''}`} aria-hidden={!isOpen}>
      <header><h2>Lớp của tôi</h2><button type="button" onClick={onClose} aria-label="Đóng danh sách lớp"><CloseOutlined /></button></header>
      {filter && <button type="button" className="teacher-overview-class-filter" onClick={filter.cycleStatus} aria-label={`Lọc lớp: ${filterLabels[filter.status]}`}>
        <FilterOutlined /> {filterLabels[filter.status]}
      </button>}
      <div className="teacher-overview-class-list">
        {filter?.isLoading ? <div className="teacher-overview-class-filter-state"><LoadingOutlined /> Đang tải lớp...</div>
          : filter?.error ? <div className="teacher-overview-class-filter-state"><span>Không thể tải danh sách lớp.</span><button type="button" onClick={filter.retry}>Thử lại</button></div>
          : displayedClasses.length === 0 ? <div className="teacher-overview-class-filter-state">{filter ? emptyMessages[filter.status] : 'Bạn chưa có lớp nào.'}</div>
          : displayedClasses.map((item) => <button key={item.classId} type="button" onClick={() => onSelect(item.classId)} className={`teacher-overview-class-card teacher-overview-class-card--${item.tone} ${item.imageUrl ? 'teacher-overview-class-card--with-image' : ''} ${item.classId === selectedClass.classId ? 'is-selected' : ''}`}>
          <span className="teacher-overview-card-pin" />
          <div className="teacher-overview-class-card__details">
            <strong>{item.className}</strong>
            <small><TeamOutlined /> {item.studentCount} học sinh</small>
          </div>
          <span className={`teacher-overview-class-card__status teacher-overview-class-card__status--${item.status.toLowerCase()}`}>
            {classStatusLabels[item.status]}
          </span>
          {item.imageUrl && <img className="teacher-overview-class-card__image" src={item.imageUrl} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
        </button>)}
        <Link to="/teacher/classes/new" className="teacher-overview-add-class"><PlusOutlined /> Thêm lớp</Link>
      </div>
    </aside>
  </>;
}
