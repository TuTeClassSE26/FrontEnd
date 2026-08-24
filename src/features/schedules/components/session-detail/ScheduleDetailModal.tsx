import { Button, Modal, Spin } from 'antd';
import './schedule-detail.css';
import { useScheduleSessionDetail } from '../../hooks/useTeacherSchedules';
import { buildSessionDetailViewModel } from '../../services/sessionDetailMapper';
import { SessionDetailTopbar } from './SessionDetailTopbar';
import { SessionDetailMetaRow } from './SessionDetailMetaRow';
import { SessionDetailMainPanel } from './SessionDetailMainPanel';
import { SessionDetailSidebar } from './SessionDetailSidebar';

interface ScheduleDetailModalProps {
  sessionId: string | null;
  onClose: () => void;
  isTeacher: boolean;
  onEditSession?: (sessionId: string) => void;
  onDeleteSession?: (sessionId: string) => Promise<void>;
}

export function ScheduleDetailModal({ sessionId, onClose, isTeacher, onEditSession, onDeleteSession }: ScheduleDetailModalProps) {
  const { data: session, isLoading, error, refetch } = useScheduleSessionDetail(sessionId);

  function handleClose() {
    onClose();
  }

  const viewModel = session ? buildSessionDetailViewModel(session, isTeacher) : null;
  const canManageSchedule = isTeacher && session?.status === 'Scheduled' && Boolean(onEditSession);

  return (
    <Modal
      title={null}
      open={Boolean(sessionId)}
      onCancel={handleClose}
      footer={null}
      destroyOnClose
      width="min(1400px, 96vw)"
      className="schedule-detail-modal"
      closable={false}
      centered={false}
      style={{ top: 20, paddingBottom: 0 }}
      styles={{ body: { padding: 0 } }}
    >
      {isLoading ? (
        <div className="schedule-detail-modal__state">
          <Spin />
          <span>Đang tải thông tin buổi học...</span>
        </div>
      ) : error || !session || !viewModel ? (
        <div className="schedule-detail-modal__state schedule-detail-modal__state--error">
          <span>Không tìm thấy buổi học.</span>
          <Button size="small" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      ) : (
        <div className="sd-shell">
          <SessionDetailTopbar
            className={viewModel.className}
            sessionLabel={viewModel.sessionLabel}
            onClose={handleClose}
            canManageSchedule={canManageSchedule}
            onEditSession={() => onEditSession?.(session.sessionId)}
            onDeleteSession={onDeleteSession ? async () => {
              await onDeleteSession(session.sessionId);
              onClose();
            } : undefined}
          />

          <div className="sd-header">
            <h1>{viewModel.title}</h1>
            <SessionDetailMetaRow viewModel={viewModel} />
          </div>

          <div className="sd-body">
            <SessionDetailMainPanel viewModel={viewModel} />
            <SessionDetailSidebar />
          </div>
        </div>
      )}
    </Modal>
  );
}
