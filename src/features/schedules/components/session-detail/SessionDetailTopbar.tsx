import type { ReactNode } from 'react';
import { Tooltip } from 'antd';
import { UNAVAILABLE_LABEL } from './sessionDetail.viewModel';

interface SessionDetailTopbarProps {
  className: string;
  sessionLabel: string;
  onClose: () => void;
}

function DisabledIconButton({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Tooltip title={title}>
      <button type="button" className="sd-icon-btn" disabled aria-label={title}>
        {children}
      </button>
    </Tooltip>
  );
}

export function SessionDetailTopbar({ className, sessionLabel, onClose }: SessionDetailTopbarProps) {
  return (
    <div className="sd-topbar">
      <div className="sd-crumb">
        <span className="sd-crumb__key">{className}</span>
        <span>/</span>
        <b>{sessionLabel}</b>
      </div>
      <div className="sd-top-actions">
        <DisabledIconButton title={UNAVAILABLE_LABEL}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </DisabledIconButton>
        <DisabledIconButton title={UNAVAILABLE_LABEL}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
        </DisabledIconButton>
        <DisabledIconButton title={UNAVAILABLE_LABEL}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
          </svg>
        </DisabledIconButton>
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
