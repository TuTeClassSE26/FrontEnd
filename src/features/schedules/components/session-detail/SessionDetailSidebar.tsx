import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMockDeletedAssignmentIds } from '@/mocks/assignments/assignmentSoftDelete.mock-store';
import { SessionDetailUnavailable } from './SessionDetailUnavailable';
import { SessionDetailUnavailableAction } from './SessionDetailUnavailableAction';
import { UNAVAILABLE_LABEL } from '../../types/sessionDetail.types';
import type { SessionAssignmentSummaryDto } from '../../types/schedule.types';

type SidebarTab = 'homework' | 'materials';
type MaterialSubTab = 'media' | 'docs' | 'links';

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
  const deletedAssignmentIds = useMockDeletedAssignmentIds();
  const visibleAssignments = assignments.filter((assignment) => !deletedAssignmentIds.has(assignment.assignmentId));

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

function MaterialsPanel() {
  const [subTab, setSubTab] = useState<MaterialSubTab>('media');

  return (
    <div className="sd-tab-panel active">
      <div className="sd-mat-filters">
        <button
          type="button"
          className={`sd-mat-btn${subTab === 'media' ? ' active' : ''}`}
          onClick={() => setSubTab('media')}
        >
          <span className="sd-mat-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </span>
          <span>Ảnh &amp; video</span>
        </button>
        <button
          type="button"
          className={`sd-mat-btn${subTab === 'docs' ? ' active' : ''}`}
          onClick={() => setSubTab('docs')}
        >
          <span className="sd-mat-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
          <span>Tài liệu</span>
        </button>
        <button
          type="button"
          className={`sd-mat-btn${subTab === 'links' ? ' active' : ''}`}
          onClick={() => setSubTab('links')}
        >
          <span className="sd-mat-circle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </span>
          <span>Link</span>
        </button>
      </div>

      <div className={`sd-mat-view${subTab === 'media' ? ' active' : ''}`}>
        <SessionDetailUnavailable />
        <div className="sd-upload-zone">
          <SessionDetailUnavailableAction className="sd-upload-btn" tooltip={UNAVAILABLE_LABEL}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Tải lên tài liệu
          </SessionDetailUnavailableAction>
          <small>Ảnh, video, PDF, Word, Excel, PowerPoint...</small>
        </div>
      </div>

      <div className={`sd-mat-view${subTab === 'docs' ? ' active' : ''}`}>
        <SessionDetailUnavailable />
        <UnavailableAddButton label="Thêm tài liệu" />
      </div>

      <div className={`sd-mat-view${subTab === 'links' ? ' active' : ''}`}>
        <SessionDetailUnavailable />
        <div className="sd-link-add">
          <input
            type="url"
            className="sd-link-input"
            placeholder="Nhập link tham khảo..."
            disabled
            aria-label="Link tài liệu"
          />
          <SessionDetailUnavailableAction className="sd-link-submit" tooltip={UNAVAILABLE_LABEL}>
            Thêm
          </SessionDetailUnavailableAction>
        </div>
      </div>
    </div>
  );
}

interface SessionDetailSidebarProps {
  assignments: SessionAssignmentSummaryDto[];
  createAssignmentPath?: string;
  createAssignmentTooltip?: string;
}

export function SessionDetailSidebar({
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
        {activeTab === 'materials' && <MaterialsPanel />}
      </div>
    </aside>
  );
}
