import { PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { TeacherOwnedClass } from '../types/teacher-classes.types';
import './teacherClassSelector.css';

interface TeacherClassSelectorProps {
  heading: string;
  selectedClass: TeacherOwnedClass;
  classes: TeacherOwnedClass[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (classId: string) => void;
}

export function TeacherClassSelector({ heading, selectedClass, classes, isOpen, onOpen, onClose, onSelect }: TeacherClassSelectorProps) {
  return <>
    <button className="teacher-overview-title-switch" type="button" onClick={onOpen} aria-expanded={isOpen} aria-controls="teacher-class-drawer">
      <h1>{heading} <strong>{selectedClass.className}</strong></h1>
      <span className="teacher-overview-title-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>
    </button>

    {isOpen && <button type="button" className="teacher-overview-drawer-overlay" aria-label="Đóng danh sách lớp" onClick={onClose} />}
    <aside id="teacher-class-drawer" className={`teacher-overview-drawer ${isOpen ? 'is-open' : ''}`} aria-hidden={!isOpen}>
      <header><h2>Lớp của tôi</h2><button type="button" onClick={onClose} aria-label="Đóng danh sách lớp">×</button></header>
      <div className="teacher-overview-class-list">
        {classes.map((item) => <button key={item.classId} type="button" onClick={() => onSelect(item.classId)} className={`teacher-overview-class-card teacher-overview-class-card--${item.tone} ${item.classId === selectedClass.classId ? 'is-selected' : ''}`}>
          <span className="teacher-overview-card-pin" />
          {item.imageUrl && <img className="teacher-overview-class-card__image" src={item.imageUrl} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
          <strong>{item.className}</strong><small><TeamOutlined /> {item.studentCount} học sinh</small>
        </button>)}
        <Link to="/teacher/classes/new" className="teacher-overview-add-class"><PlusOutlined /> Thêm lớp</Link>
      </div>
    </aside>
  </>;
}
