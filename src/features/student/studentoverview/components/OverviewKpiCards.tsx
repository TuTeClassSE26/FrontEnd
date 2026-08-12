import React from 'react';
import { KpiCard } from './KpiCard';
import type { StudentOverviewKpis } from '../types';

interface OverviewKpiCardsProps {
  kpis?: StudentOverviewKpis;
}

export const OverviewKpiCards: React.FC<OverviewKpiCardsProps> = ({ kpis }) => {
  // 1. Điểm hiện tại (Grades)
  const gradesValue = kpis?.grades?.available && kpis.grades.value ? kpis.grades.value : '8.7';
  const gradesTrend = kpis?.grades?.meta || 'Trung bình';
  const gradesNote = kpis?.grades?.detail || 'Cập nhật: 12/05';

  // 2. Học phí (Tuition)
  const tuitionValue = kpis?.tuition?.available && kpis.tuition.value ? kpis.tuition.value : 'Kỳ thu 1';
  const tuitionTrend = kpis?.tuition?.meta || 'Đã thanh toán';
  const tuitionNote = kpis?.tuition?.detail || 'Đến ngày 30/09';

  // 3. Hạn nộp bài (Next Due Assignment)
  const dueAssignmentValue = kpis?.nextDueAssignment?.available && kpis.nextDueAssignment.value ? kpis.nextDueAssignment.value : '17:00';
  const dueAssignmentTrend = kpis?.nextDueAssignment?.meta || 'Cần nộp';
  const dueAssignmentNote = kpis?.nextDueAssignment?.detail || 'Thứ 6, 17/05';

  // 4. Lịch học (Next Session)
  const nextSessionValue = kpis?.nextSession?.available && kpis.nextSession.value ? kpis.nextSession.value : '18:30';
  const nextSessionTrend = kpis?.nextSession?.meta || 'Hôm nay';
  const nextSessionNote = kpis?.nextSession?.detail || 'Phòng online 2';

  // 5. Tổng kết điểm danh (Attendance)
  const attendanceValue = kpis?.attendance?.available && kpis.attendance.value ? kpis.attendance.value : '18/20';
  const attendanceTrend = kpis?.attendance?.meta || 'Điểm danh';
  const attendanceNote = kpis?.attendance?.detail || 'Đã đi học 18 buổi';

  return (
    <div className="student-kpis">
      <KpiCard
        iconType="star"
        label="Điểm hiện tại"
        value={gradesValue}
        note={gradesNote}
        trend={gradesTrend}
        tone="green"
      />
      <KpiCard
        iconType="wallet"
        label="Học phí"
        value={tuitionValue}
        note={tuitionNote}
        trend={tuitionTrend}
        tone="amber"
      />
      <KpiCard
        iconType="assignment"
        label="Hạn nộp bài"
        value={dueAssignmentValue}
        note={dueAssignmentNote}
        trend={dueAssignmentTrend}
        tone="violet"
      />
      <KpiCard
        iconType="calendar"
        label="Lịch học"
        value={nextSessionValue}
        note={nextSessionNote}
        trend={nextSessionTrend}
        tone="blue"
      />
      <KpiCard
        iconType="attendance"
        label="Tổng kết điểm danh"
        value={attendanceValue}
        note={attendanceNote}
        trend={attendanceTrend}
        tone="rose"
      />
    </div>
  );
};
