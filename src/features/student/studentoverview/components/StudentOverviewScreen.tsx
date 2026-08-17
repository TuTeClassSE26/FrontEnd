import React, { useState } from 'react';
import { Button, Spin } from 'antd';
import {
  AppstoreOutlined,
  BookOutlined,
  CalendarOutlined,
  FileTextOutlined,
  MessageOutlined,
  PlusOutlined,
  StarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import './studentOverview.css';
import { ClassMembersModal } from './ClassMembersModal';
import { ClassSelector } from './ClassSelector';
import { JoinClassModal } from './JoinClassModal';
import { OverviewKpiCards } from './OverviewKpiCards';
import { StudyPlanPanel } from './StudyPlanPanel';
import { UpcomingAssignmentsPanel } from './UpcomingAssignmentsPanel';
import { UpcomingSchedulePanel } from './UpcomingSchedulePanel';
import type { StudentOverviewFlowController } from '../types';

interface StudentOverviewScreenProps {
  flow: StudentOverviewFlowController;
}

function getCurrentDateLabel() {
  const today = new Date();
  const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');

  return `${days[today.getDay()]}, ${day}/${month}/${today.getFullYear()}`;
}

export const StudentOverviewScreen: React.FC<StudentOverviewScreenProps> = ({ flow }) => {
  const { data, isLoading, isError, error, refetch, selectedClassId, isClassSelectionValid, onSelectClass, onPreviewJoinClass, onJoinClass, todo } = flow;
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" tip="Đang tải tổng quan lớp học..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh', gap: 16 }}>
        <p style={{ color: '#ef4444', fontWeight: 600 }}>
          {error?.message || 'Không thể tải tổng quan lớp học.'}
        </p>
        <Button type="primary" onClick={() => void refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const classes = data?.classes || [];
  const overview = data?.overview;

  const currentClassId = selectedClassId || data?.selectedClassId || classes[0]?.classId;
  const currentClassName = overview?.className || classes.find((c) => c.classId === currentClassId)?.className || 'Toán 9A';
  const teacherDisplayName = overview?.teacherDisplayName || classes.find((c) => c.classId === currentClassId)?.teacherDisplayName || 'Giáo viên';

  const hasNoClasses = classes.length === 0 && !overview;
  const hasUnavailableClass = Boolean(selectedClassId && classes.length && !isClassSelectionValid);

  return (
    <div className="student-content-shell">
      {hasNoClasses ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 24, marginTop: 20 }}>
          <h3 style={{ fontSize: 20, color: '#0b2f66', marginBottom: 8, fontWeight: 800 }}>Bạn chưa tham gia lớp học nào</h3>
          <p style={{ color: '#385178', marginBottom: 20 }}>Vui lòng tham gia lớp học để xem tổng quan lịch học, bài tập và tiến độ.</p>
          <button className="student-join-primary" type="button" onClick={() => setIsJoinModalOpen(true)}>
            <PlusOutlined /> Tham gia lớp học ngay
          </button>
        </div>
      ) : hasUnavailableClass ? (
        <div className="student-overview__unavailable-class">
          <h3>Lớp đã chọn không khả dụng</h3><p>Lớp này không nằm trong danh sách lớp bạn đang tham gia.</p>
          <div><button type="button" className="student-join-primary" onClick={() => onSelectClass(classes[0].classId)}>Xem lớp hợp lệ</button><button type="button" className="student-overview__secondary-action" onClick={() => setIsJoinModalOpen(true)}>Tham gia lớp</button></div>
        </div>
      ) : (
        <>
          {/* Page Head */}
          <div className="student-page-head">
            <div>
              <div className="student-page-title-row">
                <h1 className="student-page-title">
                  <span>Tổng quan lớp</span>
                  <ClassSelector
                    classes={classes}
                    selectedClassId={currentClassId}
                    onSelectClass={onSelectClass}
                    onJoinClass={() => setIsJoinModalOpen(true)}
                    onStatusFilterChange={(status) => flow.onStatusFilterChange?.(status)}
                  />
                </h1>
              </div>
              <div className="student-page-sub">
                Chào Minh Anh, đây là nhịp học hôm nay với {teacherDisplayName}.
              </div>
            </div>

            <div className="student-page-actions">
              <button
                className="student-overview-members-btn"
                type="button"
                onClick={() => setIsMembersModalOpen(true)}
              >
                <TeamOutlined /> Danh sách lớp
              </button>
              <div className="student-date-pill">
                <span>{getCurrentDateLabel()}</span>
                <CalendarOutlined />
              </div>
              <button
                className="student-join-primary"
                type="button"
                onClick={() => setIsJoinModalOpen(true)}
              >
                <PlusOutlined /> Tham gia lớp
              </button>
            </div>
          </div>

          {/* 5 KPI Cards */}
          <OverviewKpiCards kpis={overview?.kpis} />

          {/* 3 Grid Panels */}
          <div className="student-grid three-cols">
            <UpcomingSchedulePanel
              items={overview?.upcomingSchedule}
              teacherName={teacherDisplayName}
              className={currentClassName}
            />
            <UpcomingAssignmentsPanel items={overview?.upcomingAssignments} />
            <StudyPlanPanel todo={todo} />
          </div>

          {/* Floating Quick Dock Bar at bottom center */}
          <div className="student-dock-wrap" aria-label="Điều hướng nhanh học viên">
            <svg className="student-dock-cradle" viewBox="0 0 392 56" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M 56 0 L 336 0 A 26 26 0 0 1 362 26 A 30 30 0 0 0 392 56 L 0 56 A 30 30 0 0 0 30 26 A 26 26 0 0 1 56 0 Z" /></svg>
            <nav className="student-dock-nav">
            <Link to="/student/overview" className="student-dock-item active-home" title="Tổng quan">
              <AppstoreOutlined />
            </Link>
            <Link to="/student/profile" className="student-dock-item" title="Lịch học">
              <CalendarOutlined />
            </Link>
            <Link to="/student/profile" className="student-dock-item" title="Bài tập">
              <FileTextOutlined />
            </Link>
            <Link to="/student/profile" className="student-dock-item" title="Tài liệu">
              <BookOutlined />
            </Link>
            <Link to="/student/profile" className="student-dock-item" title="Trao đổi">
              <MessageOutlined />
            </Link>
            <span className="student-dock-item" title="Trợ lý AI" style={{ cursor: 'pointer' }}>
              <StarOutlined />
            </span>
            </nav>
          </div>
        </>
      )}

      {/* Class Members Modal */}
      <ClassMembersModal
        open={isMembersModalOpen}
        classId={currentClassId}
        className={currentClassName}
        onFetchMembers={flow.onFetchClassMembers}
        onFetchGrades={flow.onFetchClassGrades}
        onClose={() => setIsMembersModalOpen(false)}
      />

      {/* Join Class Popup Modal */}
      <JoinClassModal
        open={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onPreview={onPreviewJoinClass}
        onJoin={onJoinClass}
        onGoToClass={(classId) => {
          onSelectClass(classId);
          setIsJoinModalOpen(false);
        }}
        onSuccess={() => void refetch()}
      />
    </div>
  );
};
