import { Button, Spin, Tag, message } from 'antd';
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  DesktopOutlined,
  InfoCircleOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import {
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from '../hooks/useSessions';
import type { UserSession } from '../types';

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface ActiveSessionsPanelProps {
  onBack: () => void;
}

export function ActiveSessionsPanel({ onBack }: ActiveSessionsPanelProps) {
  const [messageApi, contextHolder] = message.useMessage();
  const { data: sessions = [], isLoading, isError, error, refetch, isFetching } = useSessions();
  const revokeSessionMutation = useRevokeSession();
  const revokeOthersMutation = useRevokeOtherSessions();

  const otherSessionsCount = sessions.filter((session) => !session.isCurrent).length;
  const isBusy = revokeSessionMutation.isPending || revokeOthersMutation.isPending;

  const handleRevokeOne = async (session: UserSession) => {
    if (session.isCurrent) return;
    try {
      await revokeSessionMutation.mutateAsync(session.sessionId);
      messageApi.success('Đã thu hồi phiên đăng nhập.');
    } catch (err: unknown) {
      messageApi.error(err instanceof Error ? err.message : 'Không thể thu hồi phiên đăng nhập.');
    }
  };

  const handleRevokeOthers = async () => {
    if (otherSessionsCount === 0) {
      messageApi.info('Không có phiên đăng nhập nào khác để thu hồi.');
      return;
    }
    try {
      await revokeOthersMutation.mutateAsync();
      messageApi.success('Đã thu hồi tất cả phiên đăng nhập khác.');
    } catch (err: unknown) {
      messageApi.error(err instanceof Error ? err.message : 'Không thể thu hồi các phiên khác.');
    }
  };

  return (
    <div className="profile-card profile-card--sessions">
      {contextHolder}
      <div className="change-pwd-head">
        <div>
          <h2 className="my-profile-title">Phiên đăng nhập</h2>
          <p className="my-profile-sub">Quản lý các thiết bị đang đăng nhập vào tài khoản của bạn.</p>
        </div>
        <Button type="default" icon={<ArrowLeftOutlined />} className="btn-white-cancel" onClick={onBack}>
          Quay lại
        </Button>
      </div>

      <div className="sessions-toolbar">
        <div className="sessions-toolbar-note">
          <InfoCircleOutlined />
          <span>Phiên hiện tại được đánh dấu dựa trên refresh token đang dùng trên trình duyệt này.</span>
        </div>
        <button
          type="button"
          className="btn-navy-primary"
          disabled={isBusy || otherSessionsCount === 0}
          onClick={() => void handleRevokeOthers()}
        >
          {revokeOthersMutation.isPending ? 'Đang thu hồi...' : 'Thu hồi phiên khác'}
        </button>
      </div>

      {isLoading || isFetching ? (
        <div className="sessions-loading">
          <Spin tip="Đang tải phiên đăng nhập..." />
        </div>
      ) : isError ? (
        <div className="sessions-empty">
          <p>{error instanceof Error ? error.message : 'Không thể tải danh sách phiên đăng nhập.'}</p>
          <button type="button" className="btn-white-cancel" onClick={() => void refetch()}>
            Thử lại
          </button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="sessions-empty">
          <SafetyCertificateOutlined className="sessions-empty-icon" />
          <p>Không có phiên đăng nhập nào được ghi nhận.</p>
        </div>
      ) : (
        <ul className="sessions-list">
          {sessions.map((session) => (
            <li
              key={session.sessionId}
              className={`sessions-item ${session.isCurrent ? 'sessions-item--current' : ''}`}
            >
              <div className="sessions-item-icon">
                <DesktopOutlined />
              </div>
              <div className="sessions-item-body">
                <div className="sessions-item-title-row">
                  <span className="sessions-item-title">
                    {session.createdByIp ? `IP ${session.createdByIp}` : 'Thiết bị không xác định'}
                  </span>
                  {session.isCurrent && <Tag color="processing">Phiên hiện tại</Tag>}
                </div>
                <p className="sessions-item-meta">
                  Tạo lúc {formatDateTime(session.createdAt)} · Hết hạn {formatDateTime(session.expiresAt)}
                </p>
              </div>
              {!session.isCurrent && (
                <button
                  type="button"
                  className="btn-bank-icon delete"
                  title="Thu hồi phiên này"
                  disabled={isBusy}
                  onClick={() => void handleRevokeOne(session)}
                >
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
