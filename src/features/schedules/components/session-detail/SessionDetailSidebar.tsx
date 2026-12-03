import { MaterialBrowser } from '@/features/materials/MaterialBrowser';
import { LoadingOutlined, RightOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { ReactNode } from 'react';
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
  onAdd?: () => void;
  addTooltip?: string;
  /** Students cannot add anything, so they do not see the button at all. */
  showAdd?: boolean;
  children?: ReactNode;
}

function SidebarPanel({ addLabel, onAdd, addTooltip, showAdd = true, children }: SidebarPanelProps) {
  return (
    <div className="sd-tab-panel active">
      <div className="sd-list-wrap">
        {!showAdd ? null : onAdd ? (
          <button type="button" className="sd-list-add" aria-label={addLabel} onClick={onAdd}>
            <span className="sd-list-add-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {addLabel}
            </span>
          </button>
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
  isTeacher: boolean;
  onOpenAssignment?: (assignmentId: string) => void;
  openingAssignmentId?: string | null;
  onCreateAssignment?: () => void;
  createAssignmentTooltip?: string;
}

function AssignmentCardContent({ assignment }: { assignment: SessionAssignmentSummaryDto }) {
  return (
    <>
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
    </>
  );
}

function HomeworkPanel({ assignments, isTeacher, onOpenAssignment, openingAssignmentId = null, onCreateAssignment, createAssignmentTooltip }: HomeworkPanelProps) {
  // Temporary frontend-only visibility while assignment soft-delete endpoints are pending.
  const assignmentLifecycles = useMockAssignmentLifecycles();
  const visibleAssignments = assignments.filter((assignment) => !assignmentLifecycles.has(assignment.assignmentId));

  return (
    <SidebarPanel
      addLabel="Thêm bài tập"
      onAdd={onCreateAssignment}
      addTooltip={createAssignmentTooltip}
      showAdd={isTeacher}
    >
      {visibleAssignments.length ? (
        <div className="sd-assignment-list">
          {visibleAssignments.map((assignment) => (
            isTeacher || !onOpenAssignment ? (
              <article className="sd-assignment-card" key={assignment.assignmentId}>
                <AssignmentCardContent assignment={assignment} />
              </article>
            ) : (
              <button
                type="button"
                className="sd-assignment-card sd-assignment-card--action"
                key={assignment.assignmentId}
                aria-label={'Làm bài ' + assignment.title}
                aria-busy={openingAssignmentId === assignment.assignmentId}
                disabled={openingAssignmentId !== null}
                onClick={() => onOpenAssignment(assignment.assignmentId)}
              >
                <AssignmentCardContent assignment={assignment} />
                <span className="sd-assignment-card__go" aria-hidden="true">
                  {openingAssignmentId === assignment.assignmentId ? <LoadingOutlined /> : <RightOutlined />}
                </span>
              </button>
            )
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
  /** Students: opens the assignment (attempt or result page). Teachers do not get it. */
  onOpenAssignment?: (assignmentId: string) => void;
  openingAssignmentId?: string | null;
  assignments: SessionAssignmentSummaryDto[];
  onCreateAssignment?: () => void;
  createAssignmentTooltip?: string;
}

export function SessionDetailSidebar({
  sessionId, isTeacher, onOpenAssignment, openingAssignmentId,
  assignments,
  onCreateAssignment,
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
            isTeacher={isTeacher}
            onOpenAssignment={onOpenAssignment}
            openingAssignmentId={openingAssignmentId}
            onCreateAssignment={onCreateAssignment}
            createAssignmentTooltip={createAssignmentTooltip}
          />
        )}
        {activeTab === 'materials' && <MaterialBrowser key={sessionId} sessionId={sessionId} canManage={isTeacher} />}
      </div>
    </aside>
  );
}
