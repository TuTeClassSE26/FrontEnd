import { useState, type ReactNode } from 'react';
import { Tooltip } from 'antd';
import { SessionDetailUnavailable } from './SessionDetailUnavailable';
import { UNAVAILABLE_LABEL } from './sessionDetail.viewModel';

type SidebarTab = 'homework' | 'test' | 'materials';
type MaterialSubTab = 'media' | 'docs' | 'links';

function DisabledAddButton({ label }: { label: string }) {
  return (
    <Tooltip title={UNAVAILABLE_LABEL}>
      <button type="button" className="sd-list-add" disabled aria-label={label}>
        <span className="sd-list-add-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {label}
        </span>
      </button>
    </Tooltip>
  );
}

function SidebarPanel({
  title,
  iconClass,
  addLabel,
  children,
}: {
  title: string;
  iconClass: string;
  addLabel: string;
  children?: ReactNode;
}) {
  return (
    <div className="sd-tab-panel active">
      <div className="sd-panel-head">
        <h3>
          <span className={`sd-ic ${iconClass}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
          {title}
        </h3>
      </div>
      <div className="sd-list-wrap">
        {children ?? <SessionDetailUnavailable />}
        <DisabledAddButton label={addLabel} />
      </div>
    </div>
  );
}

function MaterialsPanel() {
  const [subTab, setSubTab] = useState<MaterialSubTab>('media');

  return (
    <div className="sd-tab-panel active">
      <div className="sd-panel-head">
        <h3>
          <span className="sd-ic sd-ic-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          Tài liệu
        </h3>
      </div>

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
        <div className="sd-upload-zone" aria-disabled="true">
          <Tooltip title={UNAVAILABLE_LABEL}>
            <button type="button" className="sd-upload-btn" disabled>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Tải lên
            </button>
          </Tooltip>
          <small>Kéo thả hoặc bấm để tải lên ảnh, video</small>
        </div>
      </div>

      <div className={`sd-mat-view${subTab === 'docs' ? ' active' : ''}`}>
        <SessionDetailUnavailable />
        <DisabledAddButton label="Thêm tài liệu" />
      </div>

      <div className={`sd-mat-view${subTab === 'links' ? ' active' : ''}`}>
        <SessionDetailUnavailable />
        <div className="sd-link-add">
          <input
            type="url"
            className="sd-link-input"
            placeholder="Dán link tài liệu..."
            disabled
            aria-label="Link tài liệu"
          />
          <Tooltip title={UNAVAILABLE_LABEL}>
            <button type="button" className="sd-link-submit" disabled>
              Thêm
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

export function SessionDetailSidebar() {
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
          className={`sd-tab${activeTab === 'test' ? ' active' : ''}`}
          onClick={() => setActiveTab('test')}
        >
          Kiểm tra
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
          <SidebarPanel title="Bài tập" iconClass="sd-ic-green" addLabel="Thêm bài tập" />
        )}
        {activeTab === 'test' && (
          <SidebarPanel title="Kiểm tra" iconClass="sd-ic-violet" addLabel="Thêm kiểm tra" />
        )}
        {activeTab === 'materials' && <MaterialsPanel />}
      </div>
    </aside>
  );
}
