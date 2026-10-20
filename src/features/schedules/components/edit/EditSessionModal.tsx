import {
  CalendarOutlined,
  CloseOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Alert, Input, Radio, Spin } from 'antd';
import type { Dayjs } from 'dayjs';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import { useEditSession } from '../../hooks/useEditSession';
import type { CalendarEditPreview } from '../../types/scheduleEdit.types';
import type {
  ConvertToRecurringResultDto,
  ScheduleSessionDetailDto,
  UpdatePatternResultDto,
} from '../../types/schedule.types';
import { parseUtcToScheduleDayjs } from '../../utils/scheduleDateTime.utils';
import { RecurringSessionEditFields } from './RecurringSessionEditFields';
import { SingleSessionEditFields } from './SingleSessionEditFields';

interface EditSessionModalProps {
  open: boolean;
  session: ScheduleSessionDetailDto | null;
  onClose: () => void;
  onSuccess: (
    savedDate: Dayjs,
    patternResult?: UpdatePatternResultDto | ConvertToRecurringResultDto,
  ) => void;
  onDirtyChange?: (isDirty: boolean) => void;
  calendarSlot?: { dateIso: string; startHour: number } | null;
  onCalendarDraftChange?: (draft: CalendarEditPreview | null) => void;
  onCalendarSlotSelectionEnabledChange?: (enabled: boolean) => void;
}

export function EditSessionModal(props: EditSessionModalProps) {
  const editor = useEditSession(props);

  if (!props.open) return null;

  const handleSubmit = () => {
    if (!props.session) return;

    if (!editor.isRecurring) {
      if (editor.date && !editor.date.isSame(editor.startDayjs, 'day')) {
        void confirmDialog({
          type: 'primary',
          title: 'Xác nhận đổi ngày học',
          content:
            'Khi đổi ngày, thời gian của các buổi nằm giữa có thể được sắp xếp lại để giữ đúng thứ tự nội dung của lớp. Bạn có chắc muốn tiếp tục?',
          confirmText: 'Xác nhận lưu',
          cancelText: 'Hủy',
          confirmIcon: <CalendarOutlined />,
          onConfirm: editor.submitSingle,
        });
      } else {
        void editor.submitSingle();
      }
      return;
    }

    if (editor.isConvertingToRecurring) {
      void confirmDialog({
        type: 'primary',
        title: 'Xác nhận chuyển thành lịch lặp',
        content: `Buổi ngày ${editor.startDayjs.format('DD/MM/YYYY')} sẽ trở thành một phần của lịch lặp mới với ${editor.affectedDates.length} buổi dự kiến. Bạn có chắc muốn tiếp tục?`,
        confirmText: 'Xác nhận lưu',
        cancelText: 'Hủy',
        confirmIcon: <ReloadOutlined />,
        onConfirm: editor.submitRecurring,
      });
      return;
    }

    void confirmDialog({
      type: 'primary',
      title: 'Xác nhận sửa lịch lặp',
      content: `Thay đổi sẽ áp dụng từ ${editor.startDayjs.format('DD/MM/YYYY')} cho ${editor.affectedDates.length} buổi dự kiến. Các buổi trước đó và buổi đã hoàn thành sẽ được giữ nguyên. Bạn có chắc muốn tiếp tục?`,
      confirmText: 'Xác nhận lưu',
      cancelText: 'Hủy',
      confirmIcon: <ReloadOutlined />,
      onConfirm: editor.submitRecurring,
    });
  };

  if (editor.isLoadingSession) {
    return (
      <aside className="teacher-create-panel edit-session-panel">
        <div className="schedule-detail-modal__state">
          <Spin />
          <span>Đang tải thông tin buổi học...</span>
        </div>
      </aside>
    );
  }

  const panelTitle = editor.isConvertingToRecurring
    ? 'Chuyển thành lịch lặp'
    : editor.isRecurring
      ? 'Sửa lịch từ buổi này'
      : 'Sửa một buổi';

  return (
    <aside
      className="teacher-create-panel edit-session-panel"
      aria-label={panelTitle}
    >
      <header className="teacher-create-panel__head">
        <h2>{panelTitle}</h2>
        <button
          type="button"
          className="teacher-create-panel__close"
          onClick={props.onClose}
          aria-label="Đóng panel"
        >
          <CloseOutlined />
        </button>
      </header>

      <div className="teacher-create-panel__body">
        {editor.errorMsg && (
          <Alert
            type="error"
            message={editor.errorMsg}
            showIcon
            closable
            onClose={() => editor.setErrorMsg(null)}
          />
        )}

        <div className="teacher-create-panel__field">
          <label>Lớp học</label>
          <Input
            value={props.session?.className}
            disabled
            className="teacher-create-panel__input"
          />
        </div>

        <div className="teacher-create-panel__section">
          <label className="teacher-create-panel__label">
            Phạm vi áp dụng
          </label>
          <Radio.Group
            value={editor.isRecurring}
            onChange={(event) => {
              if (event.target.value) {
                editor.enableRecurringEdit();
              } else {
                editor.setErrorMsg(null);
                editor.setIsRecurring(false);
              }
            }}
            className="teacher-create-panel__radio-group"
          >
            <Radio value={false}>Chỉ buổi này</Radio>
            <Radio value={true}>
              {editor.patternId
                ? 'Buổi này và các buổi sau'
                : 'Chuyển thành lịch lặp'}
            </Radio>
          </Radio.Group>
        </div>

        {editor.isConvertingToRecurring && (
          <Alert
            type="info"
            showIcon
            className="edit-session-panel__summary"
            message={
              <>
                <strong>
                  Bắt đầu lặp từ {editor.startDayjs.format('DD/MM/YYYY')}
                </strong>
                <br />
                {editor.repeatSummary}. Dự kiến tạo{' '}
                {editor.affectedDates.length} buổi, bao gồm buổi hiện tại.
              </>
            }
          />
        )}

        {editor.isRecurring && !editor.isConvertingToRecurring && (
          <Alert
            type="info"
            showIcon
            className="edit-session-panel__summary"
            message={
              <>
                <strong>
                  Áp dụng từ {editor.startDayjs.format('DD/MM/YYYY')}
                </strong>
                <br />
                {editor.repeatSummary}. Dự kiến ảnh hưởng{' '}
                {editor.affectedDates.length} buổi. Buổi trước ngày hiệu lực và
                buổi đã hoàn thành được giữ nguyên.
              </>
            }
          />
        )}

        {editor.isRecurring ? (
          <RecurringSessionEditFields editor={editor} />
        ) : (
          <SingleSessionEditFields editor={editor} />
        )}

        {editor.previewQuery.isLoading && (
          <div className="teacher-create-panel__note">
            Đang kiểm tra xung đột lịch...
          </div>
        )}
        {editor.previewConflicts.length > 0 && (
          <Alert
            type="warning"
            showIcon
            className="edit-session-panel__conflicts"
            message="Có lịch trùng với thời gian dự kiến"
            description={`${editor.previewConflicts
              .slice(0, 3)
              .map(
                (item) =>
                  `${item.className} (${parseUtcToScheduleDayjs(item.startDateTime).format('DD/MM HH:mm')})`,
              )
              .join('; ')}${
              editor.previewConflicts.length > 3
                ? ` và ${editor.previewConflicts.length - 3} buổi khác`
                : ''
            }. Bạn vẫn có thể lưu, hệ thống sẽ kiểm tra lại.`}
          />
        )}

        <div className="teacher-create-panel__field">
          <span id="edit-location-mode">Hình thức</span>
          <Radio.Group
            aria-labelledby="edit-location-mode"
            value={editor.locationMode}
            onChange={(event) => {
              const mode = event.target.value as 'offline' | 'online';
              editor.setLocationMode(mode);
              if (mode === 'offline' && editor.location.trim().toLowerCase() === 'online') {
                editor.setLocation('');
              }
            }}
            className="teacher-create-panel__location-mode"
          >
            <Radio value="offline">Offline</Radio>
            <Radio value="online">Online</Radio>
          </Radio.Group>
        </div>
        {editor.locationMode === 'offline' ? (
          <div className="teacher-create-panel__field">
            <label htmlFor="edit-location">Địa điểm</label>
            <Input
              id="edit-location"
              value={editor.location}
              placeholder="Nhập địa điểm"
              onChange={(event) => editor.setLocation(event.target.value)}
              className="teacher-create-panel__input"
              maxLength={255}
            />
          </div>
        ) : (
          <div className="teacher-create-panel__field">
            <label htmlFor="edit-meeting-link">Link buổi học (tùy chọn)</label>
            <Input
              id="edit-meeting-link"
              value={editor.meetingLink}
              placeholder="https://meet.google.com/..."
              onChange={(event) => editor.setMeetingLink(event.target.value)}
              className="teacher-create-panel__input"
              maxLength={500}
            />
          </div>
        )}
      </div>

      <footer className="teacher-create-panel__footer">
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--cancel"
          onClick={props.onClose}
        >
          Đóng
        </button>
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--submit"
          onClick={handleSubmit}
          disabled={editor.isPending || editor.isPatternUnavailable}
        >
          {editor.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </footer>
    </aside>
  );
}
