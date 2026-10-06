import { MaterialBrowser } from '@/features/materials/MaterialBrowser';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMockAssignmentLifecycles } from '@/mocks/assignments/assignmentSoftDelete.mock-store';
import { SessionDetailUnavailable } from './SessionDetailUnavailable';
import { SessionDetailUnavailableAction } from './SessionDetailUnavailableAction';
import { UNAVAILABLE_LABEL } from '../../types/sessionDetail.types';
import type { SessionAssignmentSummaryDto } from '../../types/schedule.types';

type SidebarTab = 'homework' | 'materials';


function UnavailableAddButton({ label, tooltip = UNAVAILABLE_LABEL }: { label: string; tooltip?: string }) {
  return (
    <SessionDetailUnavailableAction className="sd-list-add is-disabled" tooltip={tooltip} aria-label={label}>
      <span className="sd-list-add-label">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        {label}
      </span>
    </SessionDetailUnavailableAction>
  );
}

interface SidebarPanelProps {
  addLabel: string;
  addPath?: string;
  addTooltip?: string;
  children?: ReactNode;
}

function SidebarPanel({ addLabel, addPath, addTooltip, children }: SidebarPanelProps) {
  return (
    <div className="sd-tab-panel active">
      <div className="sd-list-wrap">
        {addPath ? (
          <Link className="sd-list-add" to={addPath} aria-label={addLabel}>
            <span className="sd-list-add-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {addLabel}
            </span>
          </Link>
        ) : <UnavailableAddButton label={addLabel} tooltip={addTooltip} />}
        {children ?? <SessionDetailUnavailable />}
      </div>
    </div>
  );
}

function formatDeadline(deadline: string | null) {
  if (!deadline) return 'Không có hạn nộp';
  return `Hạn ${new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(deadline))}`;
}

interface HomeworkPanelProps {
  assignments: SessionAssignmentSummaryDto[];
  createAssignmentPath?: string;
  createAssignmentTooltip?: string;
}

function HomeworkPanel({ assignments, createAssignmentPath, createAssignmentTooltip }: HomeworkPanelProps) {
  // Temporary frontend-only visibility while assignment soft-delete endpoints are pending.
  const assignmentLifecycles = useMockAssignmentLifecycles();
  const visibleAssignments = assignments.filter((assignment) => !assignmentLifecycles.has(assignment.assignmentId));

  return (
    <SidebarPanel
      addLabel="Thêm bài tập"
      addPath={createAssignmentPath}
      addTooltip={createAssignmentTooltip}
    >
      {visibleAssignments.length ? (
        <div className="sd-assignment-list">
          {visibleAssignments.map((assignment) => (
            <article className="sd-assignment-card" key={assignment.assignmentId}>
              <span className="sd-assignment-card__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <div className="sd-assignment-card__copy">
                <strong>{assignment.title}</strong>
                <span>{formatDeadline(assignment.deadline)}</span>
                {assignment.submittedCount !== null && assignment.totalStudentCount !== null && (
                  <small>{assignment.submittedCount}/{assignment.totalStudentCount} đã làm</small>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="sd-assignment-empty">Chưa có bài tập nào trong buổi học này.</div>
      )}
    </SidebarPanel>
  );
}

interface SessionDetailSidebarProps {
  sessionId: string;
  isTeacher: boolean;
  assignments: SessionAssignmentSummaryDto[];
  createAssignmentPath?: string;
  createAssignmentTooltip?: string;
}

export function SessionDetailSidebar({
  sessionId, isTeacher,
  assignments,
  createAssignmentPath,
  createAssignmentTooltip,
}: SessionDetailSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('homework');

  return (
    <aside className="sd-sidebar">
      <div className="sd-sidebar-tabs">
        <button
          type="button"
          className={`sd-tab${activeTab === 'homework' ? ' active' : ''}`}
          onClick={() => setActiveTab('homework')}
        >
          Bài tập
        </button>
        <button
          type="button"
          className={`sd-tab${activeTab === 'materials' ? ' active' : ''}`}
          onClick={() => setActiveTab('materials')}
        >
          Tài liệu
        </button>
      </div>
      <div className="sd-sidebar-panels">
        {activeTab === 'homework' && (
          <HomeworkPanel
            assignments={assignments}
            createAssignmentPath={createAssignmentPath}
            createAssignmentTooltip={createAssignmentTooltip}
          />
        )}
        {activeTab === 'materials' && <MaterialBrowser key={sessionId} sessionId={sessionId} canManage={isTeacher} />}
      </div>
    </aside>
  );
}
