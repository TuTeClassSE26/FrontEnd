import React, { useState } from 'react';
import { StarOutlined } from '@ant-design/icons';
import type { StudyPlanData } from '../types';

interface StudyPlanPanelProps {
  studyPlan?: StudyPlanData;
}

const mockPlanItems = [
  'Ôn tập 2 dạng bài trong chương hiện tại',
  'Luyện thêm 3 bài nâng cao',
  'Ghi chú lỗi sai để hỏi Cô Lan',
];

export const StudyPlanPanel: React.FC<StudyPlanPanelProps> = ({ studyPlan }) => {
  const rawItems = studyPlan?.items && studyPlan.items.length > 0 ? studyPlan.items : mockPlanItems;

  const initialItems = rawItems.map((item, index) => {
    if (typeof item === 'string') {
      return { id: String(index), text: item, completed: false };
    }
    return { id: item.id || String(index), text: item.text, completed: !!item.completed };
  });

  const [items, setItems] = useState(initialItems);

  const toggleCheck = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)),
    );
  };

  return (
    <section className="student-panel">
      <header className="student-panel-head">
        <div className="student-panel-title">
          <span className="student-panel-icon b-green">
            <StarOutlined />
          </span>
          <h3>Kế hoạch học tập</h3>
        </div>
        <span className="student-panel-more">Cá nhân</span>
      </header>

      <div className="student-plan-list">
        {items.map((item) => (
          <label key={item.id} style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={item.completed}
              onChange={() => toggleCheck(item.id)}
            />
            <span style={{ textDecoration: item.completed ? 'line-through' : 'none', opacity: item.completed ? 0.6 : 1 }}>
              {item.text}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
};
