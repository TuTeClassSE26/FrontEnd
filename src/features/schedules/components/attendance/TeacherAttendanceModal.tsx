import { useRef, useState } from 'react';
import { Alert, Button, Empty, Modal } from 'antd';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';
import { useAttendanceDraft } from '../../hooks/useAttendanceDraft';
import { useAttendanceNow, useSaveAttendance } from '../../hooks/useSessionAttendance';
import type { AttendanceSheet } from '../../types/attendance.types';
import { AttendanceTable } from './AttendanceTable';
import { attendanceDate, attendanceLockText } from './attendance.utils';

interface Props {
  sheet: AttendanceSheet; receivedAt: number; className: string;
  onClose: () => void; onReload: () => Promise<unknown>;
}
export function TeacherAttendanceModal({ sheet, receivedAt, className, onClose, onReload }: Props) {
  const state = useAttendanceDraft(sheet);
  const save = useSaveAttendance(sheet.sessionId);
  const [saved, setSaved] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmationPending = useRef(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const now = useAttendanceNow(sheet.serverNow, receivedAt);
  const expired = now >= Date.parse(sheet.editableUntil);
  const neverOpened = !sheet.hasOpened && now >= Date.parse(sheet.endDateTime);
  const canEdit = sheet.canEdit && !expired && !neverOpened;
  const reason = expired ? 'Expired' : neverOpened ? 'NeverOpened' : sheet.lockReason;
  const disabled = !canEdit || save.isPending || state.stale;
  const present = Object.values(state.draft).filter(s => s === 'Present').length;
  const absent = Object.values(state.draft).filter(s => s === 'Absent').length;

  function discardThen(action: () => void) {
    if (save.isPending || confirmationPending.current) return;
    if (!state.dirty) { action(); return; }
    confirmationPending.current = true;
    pendingAction.current = action;
    setConfirmOpen(true);
  }
  function cancelConfirmation() {
    confirmationPending.current = false;
    pendingAction.current = null;
    setConfirmOpen(false);
  }
  function confirmDiscard() {
    const action = pendingAction.current;
    confirmationPending.current = false;
    pendingAction.current = null;
    setConfirmOpen(false);
    action?.();
  }
  async function submit() {
    try {
      const next = await save.mutateAsync({ expectedVersion: state.baseline.version,
        rosterToken: state.baseline.rosterToken,
        students: state.baseline.students.map(s => ({ studentId: s.studentId, status: state.draft[s.studentId] })) });
      state.reset(next); setSaved(true);
    } catch { /* The error below preserves the draft. */ }
  }
  return <Modal open centered title={<div className="attendance-modal-title">
    <span className="attendance-modal-title__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" />
      </svg>
    </span>
    <span>Điểm danh học sinh <span className="attendance-modal-title__separator">·</span> {className}</span>
  </div>} width={900} className="attendance-modal"
    onCancel={() => discardThen(onClose)} maskClosable={!save.isPending && !confirmOpen}
    keyboard={!save.isPending && !confirmOpen} closable={!save.isPending && !confirmOpen}
    footer={<div className="attendance-footer">
      <span role="status">{state.dirty ? 'Chưa lưu thay đổi' : saved ? 'Đã lưu điểm danh' : 'Không có thay đổi'}</span>
      <div><Button disabled={save.isPending} onClick={() => discardThen(onClose)}>Đóng</Button>
        <Button type="primary" className="attendance-save-btn" loading={save.isPending}
          disabled={disabled || !state.dirty || state.baseline.students.length === 0}
          onClick={() => void submit()}>Lưu thay đổi</Button></div>
    </div>}>
    <div className="attendance-session">
      <span>{attendanceDate(sheet.startDateTime)} – {attendanceDate(sheet.endDateTime)}</span>
      <span className={`attendance-deadline${canEdit ? '' : ' attendance-deadline--locked'}`}>
        {canEdit ? `Có thể sửa đến ${attendanceDate(sheet.editableUntil)}` : attendanceLockText(reason)}
      </span>
    </div>
    {!canEdit && state.dirty && <Alert type="warning" showIcon title="Thay đổi nháp chưa được lưu. Buổi học hiện không cho phép chỉnh sửa." />}
    {state.stale && <Alert type="warning" showIcon title="Điểm danh hoặc danh sách học sinh đã thay đổi ở phiên khác."
      action={<Button onClick={() => discardThen(() => { state.reset(sheet); save.reset(); })}>Tải lại</Button>} />}
    {save.error && <Alert type="error" showIcon title={getScheduleApiErrorMessage(save.error, 'Lưu điểm danh thất bại.')}
      action={<Button onClick={() => discardThen(() => { state.reset(sheet); save.reset(); void onReload(); })}>Tải lại</Button>} />}
    <div className="attendance-counts" aria-live="polite">
      <div className="attendance-counts__item attendance-counts__item--present"><span>Có mặt</span><strong>{present}</strong></div>
      <div className="attendance-counts__item attendance-counts__item--absent"><span>Vắng</span><strong>{absent}</strong></div>
      <div className="attendance-counts__item attendance-counts__item--unmarked"><span>Chưa điểm danh</span><strong>{state.baseline.students.length - present - absent}</strong></div>
      <div className="attendance-counts__item attendance-counts__item--total"><span>Tổng</span><strong>{state.baseline.students.length}</strong></div>
    </div>
    <div className="attendance-toolbar">
      <Button className="attendance-toolbar__present" disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Present')}>Có mặt tất cả</Button>
      <Button className="attendance-toolbar__absent" disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Absent')}>Vắng tất cả</Button>
    </div>
    {state.baseline.students.length ? <AttendanceTable students={state.baseline.students} draft={state.draft}
      disabled={disabled} onChange={state.setStatus} /> : <Empty description="Lớp chưa có học sinh để điểm danh" />}
    <ConfirmDialog open={confirmOpen} type="warning" title="Bỏ thay đổi chưa lưu?"
      content="Các thay đổi điểm danh chưa lưu sẽ bị mất."
      confirmText="Bỏ thay đổi" cancelText="Tiếp tục chỉnh sửa"
      onConfirm={confirmDiscard} onCancel={cancelConfirmation} />
  </Modal>;
}
