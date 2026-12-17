import { useEffect, useState } from 'react';
import { Button, Modal, Spin } from 'antd';
import dayjs from 'dayjs';
import './schedule-detail.css';
import { useScheduleSessionDetail } from '../../hooks/useSchedules';
import { buildSessionDetailViewModel } from '../../services/sessionDetailMapper';
import { SessionDetailTopbar } from './SessionDetailTopbar';
import { SessionDetailMetaRow } from './SessionDetailMetaRow';
import { SessionDetailMainPanel } from './SessionDetailMainPanel';
import { SessionTitleHeading } from './SessionTitleHeading';
import { SessionDetailSidebar } from './SessionDetailSidebar';
import type { SessionStatusDialogMode } from '../../types/sessionDetail.types';
import type { DeleteSessionScope } from '../../types/schedule.types';
import { SessionStatusDialog } from './SessionStatusDialog';
import { AssignmentSourceChooserModal } from '@/features/assignments/components/teacher/list/AssignmentSourceChooserModal';
import { teacherAssignmentAiGeneratePath, teacherAssignmentBankPath, teacherAssignmentImportPath } from '@/shared/constants/routes';

interface ScheduleDetailModalProps {
  sessionId: string | null;
  onClose: () => void;
  isTeacher: boolean;
  onEditSession?: (sessionId: string) => void;
  onDeleteSession?: (sessionId: string, scope: DeleteSessionScope) => Promise<void>;
  /** Students: opens an assignment; resolves true once they have left for another page. */
  onOpenAssignment?: (classId: string, assignmentId: string) => Promise<boolean>;
  openingAssignmentId?: string | null;
}

export function ScheduleDetailModal({
  sessionId,
  onClose,
  isTeacher,
  onEditSession,
  onDeleteSession,
  onOpenAssignment,
  openingAssignmentId,
}: ScheduleDetailModalProps) {
  const {
    data: session,
    isLoading,
    error,
    refetch,
  } = useScheduleSessionDetail(sessionId);
  const [statusDialogMode, setStatusDialogMode] =
    useState<SessionStatusDialogMode | null>(null);
  const [isAssignmentChooserOpen, setIsAssignmentChooserOpen] = useState(false);

  useEffect(() => {
    setStatusDialogMode(null);
    setIsAssignmentChooserOpen(false);
  }, [sessionId]);

  function handleClose() {
    onClose();
  }

  const viewModel = session
    ? buildSessionDetailViewModel(session, isTeacher)
    : null;
  const isScheduled = session?.status === 'Scheduled';
  const isCancelled = session?.status === 'Cancelled';
  const canManageSchedule = isTeacher && (isScheduled || isCancelled);
  const sessionStartTime = session ? new Date(session.startDateTime).getTime() : 0;
  const canCreateAssignment = Boolean(
    isTeacher
    && session
    && session.status === 'Scheduled'
    && sessionStartTime > Date.now()
    && sessionStartTime <= dayjs().add(180, 'day').endOf('day').valueOf()
  );
  const createAssignmentTooltip = isTeacher && !canCreateAssignment
    ? 'Chỉ có thể tạo đề cho buổi học tương lai.'
    : undefined;
  return (
    <>
      <Modal
        title={null}
        open={Boolean(sessionId)}
        onCancel={handleClose}
        footer={null}
        destroyOnClose
        width="min(1400px, 96vw)"
        className="schedule-detail-modal"
        closable={false}
        centered
        style={{ paddingBottom: 0 }}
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
              onEditSession={
                isScheduled && onEditSession
                  ? () => onEditSession(session.sessionId)
                  : undefined
              }
              onMarkCancelled={
                isScheduled
                  ? () => {
                      setStatusDialogMode('cancel');
                    }
                  : undefined
              }
              onRestoreSession={
                isCancelled
                  ? () => {
                      setStatusDialogMode('restore');
                    }
                  : undefined
              }
              onDeleteSession={
                isScheduled && onDeleteSession
                  ? async (scope) => {
                      await onDeleteSession(session.sessionId, scope);
                      onClose();
                    }
                  : undefined
              }
              deleteTarget={{
                sessionId: session.sessionId,
                patternId: session.patternId ?? null,
                startDateTime: session.startDateTime,
                endDateTime: session.endDateTime,
              }}
            />

            {viewModel.isCancelled && (
              <div className="sd-cancelled-banner" role="status">
                <strong>Buổi học nghỉ</strong>
                {viewModel.cancellationReason && (
                  <p>{viewModel.cancellationReason}</p>
                )}
              </div>
            )}

            <div className="sd-header">
              <SessionTitleHeading viewModel={viewModel} sessionId={session.sessionId} isTeacher={isTeacher} />
              <SessionDetailMetaRow viewModel={viewModel} sessionId={session.sessionId} isTeacher={isTeacher} />
            </div>

            <div className="sd-body">
              <SessionDetailMainPanel viewModel={viewModel} sessionId={session.sessionId} isTeacher={isTeacher} />
              <SessionDetailSidebar
                sessionId={session.sessionId}
                isTeacher={isTeacher}
                onOpenAssignment={onOpenAssignment
                  ? (assignmentId) => { void onOpenAssignment(session.classId, assignmentId).then((left) => { if (left) onClose(); }); }
                  : undefined}
                openingAssignmentId={openingAssignmentId}
                assignments={session.assignments ?? []}
                onCreateAssignment={canCreateAssignment ? () => setIsAssignmentChooserOpen(true) : undefined}
                createAssignmentTooltip={createAssignmentTooltip}
              />
            </div>
          </div>
        )}
      </Modal>
      {session && (
        <AssignmentSourceChooserModal
          open={isAssignmentChooserOpen}
          bankPath={teacherAssignmentBankPath(session.classId, session.sessionId)}
          importPath={teacherAssignmentImportPath(session.classId, session.sessionId)}
          aiGeneratePath={teacherAssignmentAiGeneratePath(session.classId, session.sessionId)}
          onClose={() => setIsAssignmentChooserOpen(false)}
        />
      )}
      {statusDialogMode && (
        <SessionStatusDialog
          sessionId={sessionId}
          mode={statusDialogMode}
          onClose={() => setStatusDialogMode(null)}
          onSuccess={() => {
            setStatusDialogMode(null);
            void refetch();
          }}
        />
      )}
    </>
  );
}
