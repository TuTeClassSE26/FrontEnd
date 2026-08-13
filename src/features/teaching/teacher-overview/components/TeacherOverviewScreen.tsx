import {
  AppstoreOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CheckSquareOutlined,
  ClockCircleOutlined,
  CreditCardOutlined,
  CopyOutlined,
  PlusOutlined,
  SettingOutlined,
  StarOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { TeacherOverviewFlowController, TeacherOverviewTone } from '../types/teacher-overview.types';
import './teacherOverview.css';

interface TeacherOverviewScreenProps { flow: TeacherOverviewFlowController; }

function formatCurrentDate() {
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
}

function ToneIcon({ tone, icon }: { tone: TeacherOverviewTone; icon?: ReactNode }) {
  const icons = { green: <StarOutlined />, amber: <CreditCardOutlined />, rose: <CheckSquareOutlined />, blue: <CalendarOutlined />, violet: <AppstoreOutlined /> };
  return <span className={`teacher-overview-icon teacher-overview-icon--${tone}`}>{icon ?? icons[tone]}</span>;
}

function QrPlaceholder() {
  return <svg className="teacher-overview-invite__qr" viewBox="0 0 120 120" role="img" aria-label="Mã QR mẫu chưa được kết nối">
    <rect width="120" height="120" rx="8" fill="#fff" />
    <path fill="#073d7b" d="M8 8h32v32H8zm8 8v16h16V16zm64-8h32v32H80zm8 8v16h16V16zM8 80h32v32H8zm8 8v16h16V88zm32-48h8v8h-8zm16 0h8v8h-8zm-8 8h16v8H56zm24 0h8v8h-8zm-32 8h8v8h-8zm16 0h8v8h-8zm16 8h24v8H80zm-32 8h8v8h-8zm16 0h8v8h-8zm16 0h8v8h-8zm24 0h8v8h-8zM48 80h8v8h-8zm16 0h24v8H64zm24 8h16v8H88zm-40 8h8v8h-8zm16 0h8v8h-8zm16 0h8v8h-8z" />
  </svg>;
}

export function TeacherOverviewScreen({ flow }: TeacherOverviewScreenProps) {
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const selectedClass = flow.selectedClass;
  const classId = selectedClass.id;
  const kpis = flow.data.kpisByClassId[classId] ?? [];
  const schedules = flow.data.schedulesByClassId[classId] ?? [];
  const tasks = flow.data.tasksByClassId[classId] ?? [];
  const notes = flow.data.notesByClassId[classId] ?? [];
  const settingsPath = `/teacher/classes/${encodeURIComponent(selectedClass.id)}/settings#invite-settings`;
  const approvalsPath = `/teacher/classes/${encodeURIComponent(selectedClass.id)}/approval-requests`;
  const copyInviteValue = async (value: string, field: 'code' | 'link') => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <main className="teacher-overview" aria-label="Tổng quan lớp giáo viên">
      <div className="teacher-overview__content">
        <header className="teacher-overview-page-head">
          <div>
            <button className="teacher-overview-title-switch" type="button" onClick={flow.openClassDrawer} aria-expanded={flow.isClassDrawerOpen} aria-controls="teacher-class-drawer">
              <h1>Tổng quan lớp <strong>{selectedClass.name}</strong></h1>
              <span className="teacher-overview-title-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>
            </button>
            <p>Chào {selectedClass.teacherName}, đây là tình hình lớp học hôm nay 👋</p>
          </div>
          <div className="teacher-overview-header-actions">
            <Link className="teacher-overview-settings-link" to={settingsPath} aria-label="Cài đặt lớp"><SettingOutlined /></Link>
            <Link className="teacher-overview-approval-link" to={approvalsPath} state={{ className: selectedClass.name }} aria-label="Duyệt học sinh vào lớp"><ClockCircleOutlined /><span>Duyệt</span>{selectedClass.pendingApprovalCount > 0 && <b>{selectedClass.pendingApprovalCount}</b>}</Link>
            <div className="teacher-overview-date-pill"><span>{formatCurrentDate()}</span><CalendarOutlined /></div>
          </div>
        </header>

        <section className="teacher-overview-kpis" aria-label="Chỉ số lớp học">
          {kpis.map((kpi) => (
            <button className={`teacher-overview-kpi${kpi.label === 'Mã mời vào lớp' ? ' teacher-overview-kpi--invite' : ''}`} key={kpi.label} type="button" onClick={kpi.label === 'Mã mời vào lớp' ? flow.openInviteDialog : undefined}>
              <div className="teacher-overview-kpi-top"><ToneIcon tone={kpi.tone} /><span className={`teacher-overview-badge teacher-overview-badge--${kpi.tone}`}>{kpi.badge}</span></div>
              <span>{kpi.label}</span><strong>{kpi.value}</strong>
            </button>
          ))}
        </section>

        <section className="teacher-overview-panels">
          <section className="teacher-overview-panel" aria-labelledby="teacher-schedule-title">
            <div className="teacher-overview-panel-head"><div className="teacher-overview-panel-title"><ToneIcon tone="violet" /><h2 id="teacher-schedule-title">Lịch sắp tới</h2></div><span className="teacher-overview-panel-more">Cả tuần</span></div>
            <div className="teacher-overview-schedule-list">
              {schedules.map((item) => <div className="teacher-overview-schedule" key={`${item.day}-${item.title}`}><div><strong>{item.day}</strong><span>{item.weekday}</span></div><p><strong>{item.title}</strong><span>{item.detail}</span></p></div>)}
            </div>
          </section>

          <section className="teacher-overview-panel" aria-labelledby="teacher-task-note-title">
            <div className="teacher-overview-panel-head"><div className="teacher-overview-segmented" aria-label="Nội dung quản lý lớp"><button type="button" className={flow.activePanelTab === 'tasks' ? 'is-active' : ''} onClick={() => flow.setActivePanelTab('tasks')}><CheckSquareOutlined /> Việc cần làm</button><button type="button" className={flow.activePanelTab === 'notes' ? 'is-active' : ''} onClick={() => flow.setActivePanelTab('notes')}><StarOutlined /> Ghi chú</button></div><span id="teacher-task-note-title" className="teacher-overview-panel-more">{flow.activePanelTab === 'tasks' ? `${tasks.filter((task) => task.completed).length}/${tasks.length}` : notes.length}</span></div>
            {flow.activePanelTab === 'tasks' ? <ul className="teacher-overview-task-list">{tasks.map((task) => <li key={task.id} className={task.completed ? 'is-completed' : ''}><CheckCircleFilled /><span>{task.label}</span>{task.dueLabel && <em className={`teacher-overview-badge teacher-overview-badge--${task.tone ?? 'blue'}`}>{task.dueLabel}</em>}</li>)}</ul> : <ol className="teacher-overview-note-list">{notes.map((note) => <li key={note}>{note}</li>)}</ol>}
          </section>
        </section>
      </div>

      {flow.isClassDrawerOpen && <button type="button" className="teacher-overview-drawer-overlay" aria-label="Đóng danh sách lớp" onClick={flow.closeClassDrawer} />}
      <aside id="teacher-class-drawer" className={`teacher-overview-drawer ${flow.isClassDrawerOpen ? 'is-open' : ''}`} aria-hidden={!flow.isClassDrawerOpen}>
        <header><h2>Lớp của tôi</h2><button type="button" onClick={flow.closeClassDrawer} aria-label="Đóng danh sách lớp">×</button></header>
        <div className="teacher-overview-class-list">{flow.data.classes.map((item) => <button key={item.id} type="button" onClick={() => flow.selectClass(item.id)} className={`teacher-overview-class-card teacher-overview-class-card--${item.tone} ${item.id === classId ? 'is-selected' : ''}`}><span className="teacher-overview-card-pin" /><strong>{item.name}</strong><span>{item.teacherName}</span><small><TeamOutlined /> {item.studentCount} học sinh</small></button>)}<Link to="/teacher/classes/new" className="teacher-overview-add-class"><PlusOutlined /> Thêm lớp</Link></div>
      </aside>

      {flow.isInviteDialogOpen && <div className="teacher-overview-invite-overlay" role="presentation" onMouseDown={flow.closeInviteDialog}><section className="teacher-overview-invite-dialog" role="dialog" aria-modal="true" aria-labelledby="teacher-invite-title" onMouseDown={(event) => event.stopPropagation()}><button type="button" className="teacher-overview-invite__close" onClick={flow.closeInviteDialog} aria-label="Đóng mã mời">×</button><h2 id="teacher-invite-title">Mã mời vào lớp</h2><p>Chia sẻ mã này để học viên tham gia <strong>{selectedClass.name}</strong>.</p><QrPlaceholder /><dl><div><dt>Mã mời</dt><dd><span>{selectedClass.inviteCode}</span><button className="teacher-overview-invite__copy" type="button" onClick={() => copyInviteValue(selectedClass.inviteCode, 'code')} aria-label="Sao chép mã mời"><CopyOutlined /></button></dd></div><div><dt>Link mời</dt><dd><span>{selectedClass.inviteLink}</span><button className="teacher-overview-invite__copy" type="button" onClick={() => copyInviteValue(selectedClass.inviteLink, 'link')} aria-label="Sao chép link mời"><CopyOutlined /></button></dd></div></dl>{copiedField && <span className="teacher-overview-invite__copied" role="status">Đã sao chép {copiedField === 'code' ? 'mã mời' : 'link mời'}</span>}<Link to={settingsPath} className="teacher-overview-invite__settings"><SettingOutlined /> Cài đặt mã mời</Link></section></div>}
    </main>
  );
}
