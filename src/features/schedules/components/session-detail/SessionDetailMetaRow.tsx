import { Tooltip } from 'antd';
import type { SessionDetailViewModel } from './sessionDetail.viewModel';
import { UNAVAILABLE_LABEL } from './sessionDetail.viewModel';

interface SessionDetailMetaRowProps {
  viewModel: SessionDetailViewModel;
}

function DisabledEditButton() {
  return (
    <Tooltip title={UNAVAILABLE_LABEL}>
      <button type="button" className="sd-edit-meta-btn" disabled aria-label={UNAVAILABLE_LABEL}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      </button>
    </Tooltip>
  );
}

export function SessionDetailMetaRow({ viewModel }: SessionDetailMetaRowProps) {
  return (
    <div className="sd-meta-row">
      <div className="sd-meta-chip">
        <div className="sd-ic sd-ic-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
        <span>{viewModel.subjectLabel}</span>
      </div>

      <div className="sd-meta-chip sd-meta-chip--attend">
        <div className="sd-ic sd-ic-violet">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" />
          </svg>
        </div>
        <span>{viewModel.attendanceLabel}</span>
        <Tooltip title={UNAVAILABLE_LABEL}>
          <button type="button" className="sd-attend-icon-btn" disabled aria-label={UNAVAILABLE_LABEL}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
              <path d="m9 14 2 2 4-4" />
            </svg>
          </button>
        </Tooltip>
      </div>

      <div className="sd-meta-chip sd-meta-chip--time">
        <div className="sd-ic sd-ic-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </div>
        <div className="sd-meta-text">
          <span>{viewModel.scheduleDateLabel}</span>
          <small className="sd-meta-sub">{viewModel.scheduleTimeLabel}</small>
        </div>
        <DisabledEditButton />
      </div>

      <div className="sd-meta-chip sd-meta-chip--format">
        <div className={`sd-ic ${viewModel.isOnline ? 'sd-ic-violet' : 'sd-ic-amber'}`}>
          {viewModel.isOnline ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 10l4.553-2.276A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          )}
        </div>
        <div className="sd-meta-text">
          <span>{viewModel.formatLabel}</span>
          <small className="sd-meta-sub">
            {viewModel.formatDetailLink ? (
              <a href={viewModel.formatDetailLink} target="_blank" rel="noopener noreferrer">
                {viewModel.formatDetail}
              </a>
            ) : (
              viewModel.formatDetail ?? UNAVAILABLE_LABEL
            )}
          </small>
        </div>
        <DisabledEditButton />
      </div>
    </div>
  );
}
