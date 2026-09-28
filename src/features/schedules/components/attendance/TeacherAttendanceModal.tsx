import { useState } from 'react';
import { Alert, Button, Empty, Modal } from 'antd';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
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
  const now = useAttendanceNow(sheet.serverNow, receivedAt);
  const expired = now >= Date.parse(sheet.editableUntil);
  const neverOpened = !sheet.hasOpened && now >= Date.parse(sheet.endDateTime);
  const canEdit = sheet.canEdit && !expired && !neverOpened;
  const reason = expired ? 'Expired' : neverOpened ? 'NeverOpened' : sheet.lockReason;
  const disabled = !canEdit || save.isPending || state.stale;
  const present = Object.values(state.draft).filter(s => s === 'Present').length;
  const absent = Object.values(state.draft).filter(s => s === 'Absent').length;

  function discardThen(action: () => void) {
    if (save.isPending) return;
    if (!state.dirty) { action(); return; }
    void confirmDialog({ type: 'warning', title: 'Bỏ thay đổi chưa lưu?',
      content: 'Các thay đổi điểm danh chưa lưu sẽ bị mất.',
      confirmText: 'Bỏ thay đổi', cancelText: 'Tiếp tục chỉnh sửa', onConfirm: action });
  }
  async function submit() {
    try {
      const next = await save.mutateAsync({ expectedVersion: state.baseline.version,
        rosterToken: state.baseline.rosterToken,
        students: state.baseline.students.map(s => ({ studentId: s.studentId, status: state.draft[s.studentId] })) });
      state.reset(next); setSaved(true);
    } catch { /* The error below preserves the draft. */ }
  }
  return <Modal open centered title="Điểm danh học sinh" width={900} className="attendance-modal"
    onCancel={() => discardThen(onClose)} maskClosable={!save.isPending} keyboard={!save.isPending}
    closable={!save.isPending}
    footer={<div className="attendance-footer">
      <span role="status">{state.dirty ? 'Chưa lưu thay đổi' : saved ? 'Đã lưu điểm danh' : 'Không có thay đổi'}</span>
      <div><Button disabled={save.isPending} onClick={() => discardThen(onClose)}>Đóng</Button>
        <Button type="primary" loading={save.isPending}
          disabled={disabled || !state.dirty || state.baseline.students.length === 0}
          onClick={() => void submit()}>Lưu thay đổi</Button></div>
    </div>}>
    <p className="attendance-session"><strong>{className}</strong><br />
      {attendanceDate(sheet.startDateTime)} – {attendanceDate(sheet.endDateTime)}</p>
    <p>{canEdit ? `Có thể sửa đến ${attendanceDate(sheet.editableUntil)}` : attendanceLockText(reason)}</p>
    {!canEdit && state.dirty && <Alert type="warning" showIcon title="Thay đổi nháp chưa được lưu. Buổi học hiện không cho phép chỉnh sửa." />}
    {state.stale && <Alert type="warning" showIcon title="Điểm danh hoặc danh sách học sinh đã thay đổi ở phiên khác."
      action={<Button onClick={() => discardThen(() => { state.reset(sheet); save.reset(); })}>Tải lại</Button>} />}
    {save.error && <Alert type="error" showIcon title={getScheduleApiErrorMessage(save.error, 'Lưu điểm danh thất bại.')}
      action={<Button onClick={() => discardThen(() => { state.reset(sheet); save.reset(); void onReload(); })}>Tải lại</Button>} />}
    <div className="attendance-toolbar">
      <Button disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Present')}>Có mặt tất cả</Button>
      <Button disabled={disabled || !state.baseline.students.length} onClick={() => state.setAll('Absent')}>Vắng tất cả</Button>
    </div>
    <div className="attendance-counts" aria-live="polite">
      <span>Có mặt: <b>{present}</b></span><span>Vắng: <b>{absent}</b></span>
      <span>Chưa điểm danh: <b>{state.baseline.students.length - present - absent}</b></span>
      <span>Tổng: <b>{state.baseline.students.length}</b></span>
    </div>
    {state.baseline.students.length ? <AttendanceTable students={state.baseline.students} draft={state.draft}
      disabled={disabled} onChange={state.setStatus} /> : <Empty description="Lớp chưa có học sinh để điểm danh" />}
  </Modal>;
}
