import { Alert, DatePicker, Input, InputNumber, Radio, Spin, TimePicker } from 'antd';
import { CalendarOutlined, CloseOutlined, ReloadOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import { useEditSession } from '../../hooks/useEditSession';
import type { CalendarEditPreview } from '../../types/scheduleEdit.types';
import type { ScheduleSessionDetailDto, UpdatePatternResultDto } from '../../types/schedule.types';
import { parseUtcToScheduleDayjs } from '../../utils/scheduleDateTime.utils';

interface EditSessionModalProps { open: boolean; session: ScheduleSessionDetailDto | null; onClose: () => void; onSuccess: (savedDate: Dayjs, patternResult?: UpdatePatternResultDto) => void; onDirtyChange?: (isDirty: boolean) => void; calendarSlot?: { dateIso: string; startHour: number } | null; onCalendarDraftChange?: (draft: CalendarEditPreview | null) => void; onCalendarSlotSelectionEnabledChange?: (enabled: boolean) => void; }
const dayOfWeekMap: Record<number, string> = { 1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7', 0: 'CN' };
const dayOfWeekFullMap: Record<number, string> = { 1: 'Thứ 2', 2: 'Thứ 3', 3: 'Thứ 4', 4: 'Thứ 5', 5: 'Thứ 6', 6: 'Thứ 7', 0: 'Chủ nhật' };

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
          content: 'Khi đổi ngày, thời gian của các buổi nằm giữa có thể được sắp xếp lại để giữ đúng thứ tự nội dung của lớp. Bạn có chắc muốn tiếp tục?',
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
  if (editor.isLoadingSession) return <aside className="teacher-create-panel edit-session-panel"><div className="schedule-detail-modal__state"><Spin /><span>Đang tải thông tin buổi học...</span></div></aside>;
  return <aside className="teacher-create-panel edit-session-panel" aria-label={editor.isRecurring ? 'Sửa lịch từ buổi này' : 'Sửa một buổi'}>
    <header className="teacher-create-panel__head"><h2>{editor.isRecurring ? 'Sửa lịch từ buổi này' : 'Sửa một buổi'}</h2><button type="button" className="teacher-create-panel__close" onClick={props.onClose} aria-label="Đóng panel"><CloseOutlined /></button></header>
    <div className="teacher-create-panel__body">
      {editor.errorMsg && <Alert type="error" message={editor.errorMsg} showIcon closable onClose={() => editor.setErrorMsg(null)} />}
      <div className="teacher-create-panel__field"><label>Lớp học</label><Input value={props.session?.className} disabled className="teacher-create-panel__input" /></div>
      {editor.patternId && <div className="teacher-create-panel__section"><label className="teacher-create-panel__label">Phạm vi áp dụng</label><Radio.Group value={editor.isRecurring} onChange={(event) => event.target.value ? editor.enableRecurringEdit() : (editor.setErrorMsg(null), editor.setIsRecurring(false))} className="teacher-create-panel__radio-group"><Radio value={false}>Chỉ buổi này</Radio><Radio value={true}>Buổi này và các buổi sau</Radio></Radio.Group></div>}
      {editor.isRecurring && <Alert type="info" showIcon className="edit-session-panel__summary" message={<><strong>Áp dụng từ {editor.startDayjs.format('DD/MM/YYYY')}</strong><br />{editor.repeatSummary}. Dự kiến ảnh hưởng {editor.affectedDates.length} buổi. Buổi trước ngày hiệu lực và buổi đã hoàn thành được giữ nguyên.</>} />}
      {!editor.isRecurring ? <SingleForm editor={editor} /> : <PatternForm editor={editor} />}
      {editor.previewQuery.isLoading && <div className="teacher-create-panel__note">Đang kiểm tra xung đột lịch...</div>}
      {editor.previewConflicts.length > 0 && <Alert type="warning" showIcon className="edit-session-panel__conflicts" message="Có lịch trùng với thời gian dự kiến" description={`${editor.previewConflicts.slice(0, 3).map((item) => `${item.className} (${parseUtcToScheduleDayjs(item.startDateTime).format('DD/MM HH:mm')})`).join('; ')}${editor.previewConflicts.length > 3 ? ` và ${editor.previewConflicts.length - 3} buổi khác` : ''}. Bạn vẫn có thể lưu, hệ thống sẽ kiểm tra lại.`} />}
      <div className="teacher-create-panel__field"><label htmlFor="edit-location">Địa điểm</label><Input id="edit-location" value={editor.location} onChange={(event) => editor.setLocation(event.target.value)} className="teacher-create-panel__input" /></div>
      <div className="teacher-create-panel__field"><label htmlFor="edit-meeting-link">Link buổi học (tùy chọn)</label><Input id="edit-meeting-link" value={editor.meetingLink} onChange={(event) => editor.setMeetingLink(event.target.value)} className="teacher-create-panel__input" /></div>
    </div>
    <footer className="teacher-create-panel__footer"><button type="button" className="teacher-create-panel__btn teacher-create-panel__btn--cancel" onClick={props.onClose}>Đóng</button><button type="button" className="teacher-create-panel__btn teacher-create-panel__btn--submit" onClick={handleSubmit} disabled={editor.isPending || editor.isPatternUnavailable}>{editor.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}</button></footer>
  </aside>;
}

function SingleForm({ editor }: { editor: ReturnType<typeof useEditSession> }) {
  const weekday = editor.date!.day();
  return <><div className="teacher-create-panel__section"><label className="teacher-create-panel__label">Ngày học & khung giờ</label><div className="teacher-create-panel__days">{[1, 2, 3, 4, 5, 6, 0].map((value) => <button key={value} type="button" className={`teacher-create-panel__day-pill${weekday === value ? ' is-selected' : ''}`} aria-pressed={weekday === value} onClick={() => editor.setDateByWeekday(value)}>{dayOfWeekMap[value]}</button>)}</div><p className="teacher-create-panel__note">Đã chọn: {dayOfWeekFullMap[weekday]}, {editor.date!.format('DD/MM/YYYY')}. Pill chỉ đổi thứ trong tuần của ngày này.</p></div><div className="teacher-create-panel__slots-box"><span className="teacher-create-panel__slots-day">{dayOfWeekFullMap[weekday]}</span><div className="teacher-create-panel__field"><label>Ngày học</label><DatePicker value={editor.date} format="DD/MM/YYYY" disabledDate={(candidate) => candidate.isBefore(editor.nowSchedule, 'day')} onChange={editor.setDate} className="teacher-create-panel__input" /></div><div className="teacher-create-panel__slot-row"><TimePicker value={editor.startTime} format="HH:mm" minuteStep={15} disabledTime={editor.disabledStartTime} onChange={editor.syncEndTime} className="teacher-create-panel__time-picker" /><span className="teacher-create-panel__arrow">→</span><TimePicker value={editor.endTime} format="HH:mm" minuteStep={15} disabledTime={editor.disabledEndTime} onChange={editor.setEndTime} className="teacher-create-panel__time-picker" /></div><p className="teacher-create-panel__note">Hoặc chọn ngày và giờ mới trực tiếp trên lịch.</p><p className="teacher-create-panel__note">Không thể chuyển lịch về thời điểm đã qua. Giờ kết thúc phải sau giờ bắt đầu.</p><button type="button" className="teacher-create-panel__btn teacher-create-panel__btn--cancel edit-session-panel__reset" onClick={editor.resetToOriginalSession}>Khôi phục giờ gốc</button></div></>;
}

function PatternForm({ editor }: { editor: ReturnType<typeof useEditSession> }) {
  return <>
    {editor.patternQuery.isLoading && <div className="schedule-detail-modal__state"><Spin /><span>Đang tải lịch lặp hiện tại...</span></div>}
    {editor.patternQuery.isError && <Alert type="error" showIcon message="Không thể tải lịch lặp. Vui lòng chọn “Chỉ buổi này” để sửa riêng buổi này." />}
    <div className="teacher-create-panel__section"><label className="teacher-create-panel__label">Ngày học trong tuần</label><div className="teacher-create-panel__days">{[1, 2, 3, 4, 5, 6, 0].map((value) => <button key={value} type="button" className={`teacher-create-panel__day-pill${editor.selectedDays.includes(value) ? ' is-selected' : ''}`} aria-pressed={editor.selectedDays.includes(value)} onClick={() => editor.setSelectedDays([value])}>{dayOfWeekMap[value]}</button>)}</div></div>
    <div className="teacher-create-panel__slots-box"><span className="teacher-create-panel__slots-day">Khung giờ</span><div className="teacher-create-panel__slot-row"><TimePicker value={editor.seriesStartTime} format="HH:mm" minuteStep={15} onChange={editor.syncSeriesEndTime} className="teacher-create-panel__time-picker" /><span className="teacher-create-panel__arrow">→</span><TimePicker value={editor.seriesEndTime} format="HH:mm" minuteStep={15} onChange={(value) => value && editor.setSeriesEndTime(value)} className="teacher-create-panel__time-picker" /></div><p className="teacher-create-panel__note">Xem trước trên lịch: {dayOfWeekFullMap[editor.selectedDays[0] ?? editor.startDayjs.day()]}, {editor.seriesStartTime.format('HH:mm')}–{editor.seriesEndTime.format('HH:mm')}.</p></div>
    <div className="teacher-create-panel__section"><label className="teacher-create-panel__label">Kết thúc lặp lại</label><Radio.Group value={editor.repeatUntilType === 'UntilDate' ? 'UntilDate' : 'AfterOccurrences'} onChange={(event) => editor.setRepeatUntilType(event.target.value === 'UntilDate' ? 'UntilDate' : 'AfterOccurrences')}><Radio value="AfterOccurrences">Sau số buổi</Radio><Radio value="UntilDate">Đến ngày</Radio></Radio.Group>{editor.repeatUntilType === 'UntilDate' ? <div className="teacher-create-panel__field"><label htmlFor="edit-series-end-date">Lặp đến</label><DatePicker id="edit-series-end-date" value={editor.seriesEndDate} format="DD/MM/YYYY" onChange={editor.setSeriesEndDate} /></div> : <div className="teacher-create-panel__field"><label htmlFor="edit-series-occurrences">Số buổi còn lại</label><InputNumber id="edit-series-occurrences" min={1} max={50} value={editor.occurrences} onChange={(value) => editor.setOccurrences(Number(value ?? 1))} /></div>}<p className="teacher-create-panel__note">{editor.repeatSummary}</p></div>
  </>;
}
