import React from 'react';
import { FileTextOutlined } from '@ant-design/icons';
import type { UpcomingAssignmentItem } from '../types';

interface UpcomingAssignmentsPanelProps {
  items?: UpcomingAssignmentItem[];
}

const mockAssignments: UpcomingAssignmentItem[] = [
  {
    id: '1',
    title: 'Bài tập Toán - Chương 3',
    label: 'Bài tập Toán - Chương 3',
    deadline: '17/05',
  },
  {
    id: '2',
    title: 'Bài văn nghị luận xã hội',
    label: 'Bài văn nghị luận xã hội',
    deadline: '18/05',
  },
  {
    id: '3',
    title: 'Worksheet Tiếng Anh',
    label: 'Worksheet Tiếng Anh',
    deadline: '19/05',
  },
];

export const UpcomingAssignmentsPanel: React.FC<UpcomingAssignmentsPanelProps> = ({
  items,
}) => {
  const displayItems = items && items.length > 0 ? items : mockAssignments;

  return (
    <section className="student-panel">
      <header className="student-panel-head">
        <div className="student-panel-title">
          <span className="student-panel-icon b-rose">
            <FileTextOutlined />
          </span>
          <h3>Bài tập sắp nộp</h3>
        </div>
        <span className="student-panel-more">{displayItems.length} việc</span>
      </header>

      <div className="student-task-list">
        {displayItems.map((item) => (
          <div className="student-task-row" key={item.id}>
            <div className="student-task-left">
              <span className="student-check-dot" />
              <span className="student-task-title">{item.title || item.label}</span>
            </div>
            <strong className="student-task-deadline">{item.deadline || item.meta || '17/05'}</strong>
          </div>
        ))}
      </div>
    </section>
  );
};
