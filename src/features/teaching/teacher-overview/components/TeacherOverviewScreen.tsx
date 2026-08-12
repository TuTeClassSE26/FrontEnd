import {
  AppstoreOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CheckSquareOutlined,
  CreditCardOutlined,
  PlusOutlined,
  StarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type {
  TeacherOverviewClassStatus,
  TeacherOverviewFlowController,
  TeacherOverviewTone,
} from '../types/teacher-overview.types';
import './teacherOverview.css';

interface TeacherOverviewScreenProps {
  flow: TeacherOverviewFlowController;
}

function formatCurrentDate() {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date());
}

function ToneIcon({ tone, icon }: { tone: TeacherOverviewTone; icon?: ReactNode }) {
  const icons = {
    green: <StarOutlined />,
    amber: <CreditCardOutlined />,
    rose: <CheckSquareOutlined />,
    blue: <CalendarOutlined />,
    violet: <AppstoreOutlined />,
  };
  return <span className={`teacher-overview-icon teacher-overview-icon--${tone}`}>{icon ?? icons[tone]}</span>;
}

function ClassStatusPanel({ status }: { status: TeacherOverviewClassStatus }) {
  const strongPercent = (status.learningStrong / status.totalStudents) * 100;
  const supportPercent = (status.needsSupport / status.totalStudents) * 100;
  const atRiskPercent = (status.atRisk / status.totalStudents) * 100;
  return (
    <section className="teacher-overview-panel" aria-labelledby="teacher-class-status-title">
      <div className="teacher-overview-panel-head">
        <div className="teacher-overview-panel-title"><ToneIcon tone="blue" icon={<TeamOutlined />} /><h2 id="teacher-class-status-title">Tình trạng lớp học</h2></div>
        <span className="teacher-overview-panel-more">Xem chi tiết</span>
      </div>
      <div className="teacher-overview-status-content">
        <div
          className="teacher-overview-donut"
          style={{ background: `conic-gradient(#38b878 0 ${strongPercent}%, #f4aa32 ${strongPercent}% ${strongPercent + supportPercent}%, #ed647c ${strongPercent + supportPercent}% ${strongPercent + supportPercent + atRiskPercent}%, #edf2f7 0)` }}
        >
          <div><strong>{status.totalStudents}</strong><span>học sinh</span></div>
        </div>
        <ul className="teacher-overview-legend">
          <li><i className="teacher-overview-dot teacher-overview-dot--green" /><span>Vững kiến thức<small>{status.learningStrong} học sinh ({strongPercent.toFixed(1)}%)</small></span></li>
          <li><i className="teacher-overview-dot teacher-overview-dot--amber" /><span>Cần hỗ trợ<small>{status.needsSupport} học sinh ({supportPercent.toFixed(1)}%)</small></span></li>
          <li><i className="teacher-overview-dot teacher-overview-dot--rose" /><span>Nguy cơ<small>{status.atRisk} học sinh ({atRiskPercent.toFixed(1)}%)</small></span></li>
        </ul>
      </div>
      <div className="teacher-overview-mini-stats">
        <div><strong>{status.onTimeSubmissionRate}</strong><span>Tỷ lệ nộp bài đúng hạn</span></div>
        <div><strong>{status.attendanceRate}</strong><span>Đi học đầy đủ tuần này</span></div>
      </div>
    </section>
  );
}

export function TeacherOverviewScreen({ flow }: TeacherOverviewScreenProps) {
  const classId = flow.selectedClass.id;
  const kpis = flow.data.kpisByClassId[classId] ?? [];
  const schedules = flow.data.schedulesByClassId[classId] ?? [];
  const status = flow.data.statusesByClassId[classId];
  const tasks = flow.data.tasksByClassId[classId] ?? [];
  const notes = flow.data.notesByClassId[classId] ?? [];

  return (
    <main className="teacher-overview" aria-label="Tổng quan lớp giáo viên">
      <div className="teacher-overview__content">
        <header className="teacher-overview-page-head">
          <div>
            <button className="teacher-overview-title-switch" type="button" onClick={flow.openClassDrawer} aria-expanded={flow.isClassDrawerOpen} aria-controls="teacher-class-drawer">
              <h1>Tổng quan lớp <strong>{flow.selectedClass.name}</strong></h1>
              <span className="teacher-overview-title-chevron" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </button>
            <p>Chào {flow.selectedClass.teacherName}, đây là tình hình lớp học hôm nay 👋</p>
          </div>
          <div className="teacher-overview-date-pill"><span>{formatCurrentDate()}</span><CalendarOutlined /></div>
        </header>

        <section className="teacher-overview-kpis" aria-label="Chỉ số lớp học">
          {kpis.map((kpi) => (
            <article className="teacher-overview-kpi" key={kpi.label}>
              <div className="teacher-overview-kpi-top"><ToneIcon tone={kpi.tone} /><span className={`teacher-overview-badge teacher-overview-badge--${kpi.tone}`}>{kpi.badge}</span></div>
              <span>{kpi.label}</span><strong>{kpi.value}</strong><small>{kpi.detail}</small>
            </article>
          ))}
        </section>

        <section className="teacher-overview-panels">
          <section className="teacher-overview-panel" aria-labelledby="teacher-schedule-title">
            <div className="teacher-overview-panel-head"><div className="teacher-overview-panel-title"><ToneIcon tone="violet" /><h2 id="teacher-schedule-title">Lịch sắp tới</h2></div><span className="teacher-overview-panel-more">Cả tuần</span></div>
            <div className="teacher-overview-schedule-list">
              {schedules.map((item) => <div className="teacher-overview-schedule" key={`${item.day}-${item.title}`}><div><strong>{item.day}</strong><span>{item.weekday}</span></div><p><strong>{item.title}</strong><span>{item.detail}</span></p></div>)}
            </div>
          </section>

          {status && <ClassStatusPanel status={status} />}

          <section className="teacher-overview-panel" aria-labelledby="teacher-task-note-title">
            <div className="teacher-overview-panel-head">
              <div className="teacher-overview-segmented" aria-label="Nội dung quản lý lớp">
                <button type="button" className={flow.activePanelTab === 'tasks' ? 'is-active' : ''} onClick={() => flow.setActivePanelTab('tasks')}><CheckSquareOutlined /> Việc cần làm</button>
                <button type="button" className={flow.activePanelTab === 'notes' ? 'is-active' : ''} onClick={() => flow.setActivePanelTab('notes')}><StarOutlined /> Ghi chú</button>
              </div>
              <span id="teacher-task-note-title" className="teacher-overview-panel-more">{flow.activePanelTab === 'tasks' ? `${tasks.filter((task) => task.completed).length}/${tasks.length}` : notes.length}</span>
            </div>
            {flow.activePanelTab === 'tasks' ? (
              <ul className="teacher-overview-task-list">
                {tasks.map((task) => <li key={task.id} className={task.completed ? 'is-completed' : ''}><CheckCircleFilled /><span>{task.label}</span>{task.dueLabel && <em className={`teacher-overview-badge teacher-overview-badge--${task.tone ?? 'blue'}`}>{task.dueLabel}</em>}</li>)}
              </ul>
            ) : (
              <ol className="teacher-overview-note-list">{notes.map((note) => <li key={note}>{note}</li>)}</ol>
            )}
          </section>
        </section>
      </div>

      {flow.isClassDrawerOpen && <button type="button" className="teacher-overview-drawer-overlay" aria-label="Đóng danh sách lớp" onClick={flow.closeClassDrawer} />}
      <aside id="teacher-class-drawer" className={`teacher-overview-drawer ${flow.isClassDrawerOpen ? 'is-open' : ''}`} aria-hidden={!flow.isClassDrawerOpen}>
        <header><h2>Lớp của tôi</h2><button type="button" onClick={flow.closeClassDrawer} aria-label="Đóng danh sách lớp">×</button></header>
        <div className="teacher-overview-class-list">
          {flow.data.classes.map((item) => <button key={item.id} type="button" onClick={() => flow.selectClass(item.id)} className={`teacher-overview-class-card teacher-overview-class-card--${item.tone} ${item.id === classId ? 'is-selected' : ''}`}><span className="teacher-overview-card-pin" /><strong>{item.name}</strong><span>{item.teacherName}</span><small><TeamOutlined /> {item.studentCount} học sinh</small></button>)}
          <Link to="/teacher/classes/new" className="teacher-overview-add-class"><PlusOutlined /> Thêm lớp</Link>
        </div>
      </aside>

    </main>
  );
}
