import React from 'react';
import {
  CalendarOutlined,
  CreditCardOutlined,
  FileTextOutlined,
  RiseOutlined,
  StarOutlined,
} from '@ant-design/icons';
import type { KpiTone } from '../types';

interface KpiCardProps {
  iconType: 'chart' | 'wallet' | 'assignment' | 'calendar' | 'attendance' | 'star';
  label: string;
  value: string;
  note: string;
  trend: string;
  tone: KpiTone;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  iconType,
  label,
  value,
  note,
  trend,
  tone,
}) => {
  const renderIcon = () => {
    switch (iconType) {
      case 'star':
        return <StarOutlined />;
      case 'wallet':
        return <CreditCardOutlined />;
      case 'assignment':
        return <FileTextOutlined />;
      case 'calendar':
        return <CalendarOutlined />;
      case 'attendance':
      case 'chart':
      default:
        return <RiseOutlined />;
    }
  };

  return (
    <article className="student-kpi">
      <div className="student-kpi-top">
        <span className={`student-kpi-badge b-${tone}`}>
          {renderIcon()}
        </span>
        <span className={`student-kpi-trend b-${tone}`}>{trend}</span>
      </div>
      <span className="student-kpi-label">{label}</span>
      <strong className="student-kpi-value">{value}</strong>
      <span className="student-kpi-note">{note}</span>
    </article>
  );
};
