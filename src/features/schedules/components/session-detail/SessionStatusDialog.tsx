import { useEffect, useState } from 'react';
import { Alert, Input, Modal, message } from 'antd';
import { useUpdateSessionStatusMutation } from '../../hooks/useTeacherSchedules';
import type { SessionStatusDialogMode } from '../../types/sessionDetail.types';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';
import './schedule-detail.css';

interface SessionStatusDialogProps {
  sessionId: string | null;
  mode: SessionStatusDialogMode | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function SessionStatusDialog({
  sessionId,
  mode,
  onClose,
  onSuccess,
}: SessionStatusDialogProps) {
  const updateStatusMutation = useUpdateSessionStatusMutation(sessionId ?? '');
  const [cancellationReason, setCancellationReason] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    setCancellationReason('');
    setStatusError(null);
  }, [mode, sessionId]);

  function handleClose() {
    if (updateStatusMutation.isPending) return;
    onClose();
  }

  async function handleStatusChange() {
    if (!mode || !sessionId) return;
    setStatusError(null);

    try {
      await updateStatusMutation.mutateAsync({
        status: mode === 'cancel' ? 'Cancelled' : 'Scheduled',
        cancellationReason:
          mode === 'cancel' ? cancellationReason.trim() || null : null,
      });
      message.success(
        mode === 'cancel'
          ? 'Đã đánh dấu buổi học là Nghỉ.'
          : 'Đã khôi phục buổi học.',
      );
      onClose();
      onSuccess?.();
    } catch (error) {
      setStatusError(
        getScheduleApiErrorMessage(
          error,
          'Không thể cập nhật trạng thái buổi học.',
        ),
      );
    }
  }

  return (
    <Modal
      open={Boolean(mode && sessionId)}
      title={
        mode === 'cancel' ? 'Đánh dấu buổi học là Nghỉ' : 'Khôi phục buổi học'
      }
      okText={mode === 'cancel' ? 'Xác nhận nghỉ' : 'Khôi phục'}
      cancelText="Đóng"
      confirmLoading={updateStatusMutation.isPending}
      onOk={() => void handleStatusChange()}
      onCancel={handleClose}
      destroyOnClose
      centered
      className="sd-status-dialog"
    >
      {statusError && (
        <Alert
          type="error"
          showIcon
          message={statusError}
          className="sd-status-dialog__error"
        />
      )}
      {mode === 'cancel' ? (
        <div className="sd-status-dialog__content">
          <p>
            Buổi học vẫn được giữ trên lịch và hiển thị với trạng thái Nghỉ.
          </p>
          <label htmlFor="session-cancellation-reason">
            Lý do nghỉ (không bắt buộc)
          </label>
          <div className="sd-status-dialog__reason-field">
            <Input.TextArea
              id="session-cancellation-reason"
              value={cancellationReason}
              onChange={(event) => setCancellationReason(event.target.value)}
              maxLength={500}
              showCount
              rows={4}
              placeholder="Ví dụ: Giáo viên bận công việc đột xuất"
            />
          </div>
        </div>
      ) : (
        <p>
          Buổi học sẽ trở lại trạng thái Đã lên lịch và hệ thống sẽ kiểm tra
          trùng lịch trước khi khôi phục.
        </p>
      )}
    </Modal>
  );
}
