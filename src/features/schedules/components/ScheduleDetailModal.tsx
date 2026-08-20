import { Button, Modal, Spin } from 'antd';
import './schedule-detail.css';
import { useScheduleSessionDetail } from '../hooks/useTeacherSchedules';
import { buildSessionDetailViewModel } from './session-detail/sessionDetail.viewModel';
import { SessionDetailTopbar } from './session-detail/SessionDetailTopbar';
import { SessionDetailMetaRow } from './session-detail/SessionDetailMetaRow';
import { SessionDetailMainPanel } from './session-detail/SessionDetailMainPanel';
import { SessionDetailSidebar } from './session-detail/SessionDetailSidebar';

interface ScheduleDetailModalProps {
  sessionId: string | null;
  onClose: () => void;
  isTeacher: boolean;
}

export function ScheduleDetailModal({ sessionId, onClose, isTeacher }: ScheduleDetailModalProps) {
  const { data: session, isLoading, error, refetch } = useScheduleSessionDetail(sessionId);

  function handleClose() {
    onClose();
  }

  const viewModel = session ? buildSessionDetailViewModel(session, isTeacher) : null;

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
          />

          {viewModel.isCancelled && viewModel.cancellationReason && (
            <div className="sd-cancelled-banner">
              <div>
                <strong>Buổi học đã bị hủy</strong>
                <p>{viewModel.cancellationReason}</p>
              </div>
            </div>
          )}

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
