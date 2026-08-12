import { Button, Spin, Tag } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, DesktopOutlined, InfoCircleOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { ActiveSessionsController } from '../types/sessions.types';

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function ActiveSessionsPanel({ sessions: flow, onBack }: { sessions: ActiveSessionsController; onBack: () => void }) {
  return (
    <div className="profile-card profile-card--sessions">
      {flow.messageContextHolder}
      <div className="change-pwd-head">
        <div>
          <h2 className="my-profile-title">Phiên đăng nhập</h2>
          <p className="my-profile-sub">Quản lý các thiết bị đang đăng nhập vào tài khoản của bạn.</p>
        </div>
        <Button type="default" icon={<ArrowLeftOutlined />} className="btn-white-cancel" onClick={onBack}>Quay lại</Button>
      </div>

      <div className="sessions-toolbar">
        <div className="sessions-toolbar-note">
          <InfoCircleOutlined />
          <span>Phiên hiện tại được đánh dấu dựa trên refresh token đang dùng trên trình duyệt này.</span>
        </div>
        <button type="button" className="btn-navy-primary" disabled={flow.isBusy || flow.otherSessionsCount === 0} onClick={() => void flow.handleRevokeOthers()}>
          {flow.revokeOthersPending ? 'Đang thu hồi...' : 'Thu hồi phiên khác'}
        </button>
      </div>

      {flow.isLoading || flow.isFetching ? (
        <div className="sessions-loading"><Spin tip="Đang tải phiên đăng nhập..." /></div>
      ) : flow.isError ? (
        <div className="sessions-empty">
          <p>{flow.error instanceof Error ? flow.error.message : 'Không thể tải danh sách phiên đăng nhập.'}</p>
          <button type="button" className="btn-white-cancel" onClick={() => void flow.refetch()}>Thử lại</button>
        </div>
      ) : flow.sessions.length === 0 ? (
        <div className="sessions-empty">
          <SafetyCertificateOutlined className="sessions-empty-icon" />
          <p>Không có phiên đăng nhập nào được ghi nhận.</p>
        </div>
      ) : (
        <ul className="sessions-list">
          {flow.sessions.map((session) => (
            <li key={session.sessionId} className={`sessions-item ${session.isCurrent ? 'sessions-item--current' : ''}`}>
              <div className="sessions-item-icon"><DesktopOutlined /></div>
              <div className="sessions-item-body">
                <div className="sessions-item-title-row">
                  <span className="sessions-item-title">{session.createdByIp ? `IP ${session.createdByIp}` : 'Thiết bị không xác định'}</span>
                  {session.isCurrent && <Tag color="processing">Phiên hiện tại</Tag>}
                </div>
                <p className="sessions-item-meta">Tạo lúc {formatDateTime(session.createdAt)} · Hết hạn {formatDateTime(session.expiresAt)}</p>
              </div>
              {!session.isCurrent && (
                <button type="button" className="btn-bank-icon delete" title="Thu hồi phiên này" disabled={flow.isBusy} onClick={() => void flow.handleRevokeOne(session)}>
                  <DeleteOutlined />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
