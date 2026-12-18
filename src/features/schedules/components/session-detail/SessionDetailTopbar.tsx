import { SessionActionMenu } from '../calendar/SessionActionMenu';
import type { DeleteSessionTarget } from '../delete/DeleteSessionDialog';
import type { DeleteSessionScope } from '../../types/schedule.types';

interface SessionDetailTopbarProps {
  className: string;
  sessionLabel: string | null;
  onClose: () => void;
  canManageSchedule: boolean;
  onEditSession?: () => void;
  onDeleteSession?: (scope: DeleteSessionScope) => void | Promise<void>;
  deleteTarget?: DeleteSessionTarget;
  onMarkCancelled?: () => void;
  onRestoreSession?: () => void;
}

export function SessionDetailTopbar({
  className,
  sessionLabel,
  onClose,
  canManageSchedule,
  onEditSession,
  onDeleteSession,
  deleteTarget,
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
        {canManageSchedule && (
          <SessionActionMenu
            onEdit={onEditSession}
            onDelete={onDeleteSession}
            deleteTarget={deleteTarget}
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
