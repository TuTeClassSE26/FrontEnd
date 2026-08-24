import type { ReactNode } from 'react';
import { SessionActionMenu } from '../calendar/SessionActionMenu';
import { SessionDetailUnavailableAction } from './SessionDetailUnavailableAction';

interface SessionDetailTopbarProps {
  className: string;
  sessionLabel: string | null;
  onClose: () => void;
  canManageSchedule: boolean;
  onEditSession?: () => void;
  onDeleteSession?: () => void;
  onMarkCancelled?: () => void;
  onRestoreSession?: () => void;
}

function UnavailableIconButton({ children }: { children: ReactNode }) {
  return (
    <SessionDetailUnavailableAction className="sd-icon-btn">
      {children}
    </SessionDetailUnavailableAction>
  );
}

export function SessionDetailTopbar({
  className,
  sessionLabel,
  onClose,
  canManageSchedule,
  onEditSession,
  onDeleteSession,
  onMarkCancelled,
  onRestoreSession,
}: SessionDetailTopbarProps) {
  return (
    <div className="sd-topbar">
      <div className="sd-crumb">
        <span className="sd-crumb__key">{className}</span>
        {sessionLabel && (
          <>
            <span>/</span>
            <b>{sessionLabel}</b>
          </>
        )}
      </div>
      <div className="sd-top-actions">
        <UnavailableIconButton>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </UnavailableIconButton>
        <UnavailableIconButton>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
        </UnavailableIconButton>
        {canManageSchedule && (
          <SessionActionMenu
            onEdit={onEditSession}
            onDelete={onDeleteSession}
            onMarkCancelled={onMarkCancelled}
            onRestore={onRestoreSession}
            triggerClassName="sd-icon-btn"
            triggerAriaLabel="Thao tác buổi học"
          />
        )}
        <button
          type="button"
          className="sd-icon-btn"
          onClick={onClose}
          aria-label="Đóng"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
