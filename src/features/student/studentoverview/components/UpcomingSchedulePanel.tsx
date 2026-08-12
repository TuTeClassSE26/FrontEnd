import React from 'react';
import { CalendarOutlined } from '@ant-design/icons';
import type { UpcomingScheduleItem } from '../types';

interface UpcomingSchedulePanelProps {
  items?: UpcomingScheduleItem[];
  teacherName?: string;
  className?: string;
}

const mockSchedule: UpcomingScheduleItem[] = [
  {
    id: '1',
    date: 'Thứ 4 (Hôm nay)',
    time: '19:30 - 21:00',
    subject: 'Toán 9A',
    teacher: 'Cô Lan · Phòng online 2',
  },
  {
    id: '2',
    date: 'Thứ 6 (14/08)',
    time: '19:30 - 21:00',
    subject: 'Toán 9A',
    teacher: 'Ôn tập chương 3',
  },
];

const renderFormattedDate = (rawDate: string) => {
  const match = rawDate.match(/^([^(]+)(?:\s*\(([^)]+)\))?/);
  if (match) {
    const mainDay = match[1].trim();
    const subLabel = match[2];
    return (
      <span className="student-day-title-wrap">
        <span className="student-day-main">{mainDay}</span>
        {subLabel && <span className="student-day-sub">({subLabel})</span>}
      </span>
    );
  }
  return <span className="student-day-main">{rawDate}</span>;
};

export const UpcomingSchedulePanel: React.FC<UpcomingSchedulePanelProps> = ({
  items,
  teacherName,
  className,
}) => {
  const displayItems = items && items.length > 0 ? items : mockSchedule;

  return (
    <section className="student-panel">
      <header className="student-panel-head">
        <div className="student-panel-title">
          <span className="student-panel-icon b-violet">
            <CalendarOutlined />
          </span>
          <h3>Lịch sắp tới</h3>
        </div>
        <span className="student-panel-more">Tuần này</span>
      </header>

      <div className="student-schedule-list">
        {displayItems.map((item) => (
          <article className="student-schedule-item" key={item.id}>
            <div className="student-day-chip">
              <strong>{renderFormattedDate(item.date)}</strong>
              <span>{item.time}</span>
            </div>
            <div className="student-schedule-info">
              <strong>{item.subject || className || 'Toán 9A'}</strong>
              <span>{item.teacher || (teacherName ? `Cô ${teacherName} · Phòng online 2` : 'Cô Lan · Phòng online 2')}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
