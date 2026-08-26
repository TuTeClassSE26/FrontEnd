import { CalendarOutlined, FileTextOutlined } from '@ant-design/icons'
import { DatePicker, Input, InputNumber, Radio, Select, Switch } from 'antd'
import dayjs from 'dayjs'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { AssignmentPublicationFormValue } from '../../../types/assignmentPublication.types'

interface AssignmentSettingsFormProps {
  className: string
  originalFileName: string
  sessions: ScheduleSessionDto[]
  sessionsLoading: boolean
  sessionsError: string | null
  value: AssignmentPublicationFormValue
  errors: Partial<Record<keyof AssignmentPublicationFormValue, string>>
  onChange: (value: AssignmentPublicationFormValue) => void
}

function sessionLabel(session: ScheduleSessionDto) {
  const start = dayjs(session.startDateTime)
  return `${start.format('DD/MM/YYYY · HH:mm')} – ${session.subjectName ?? session.className}`
}

export function AssignmentSettingsForm({ className, originalFileName, sessions, sessionsLoading, sessionsError, value, errors, onChange }: AssignmentSettingsFormProps) {
  const update = (patch: Partial<AssignmentPublicationFormValue>) => onChange({ ...value, ...patch })
  return <div className="teacher-assignment-workflow__settings-form">
    <fieldset>
      <legend>Loại bài</legend>
      <Radio.Group value={value.assignmentType} buttonStyle="solid" onChange={(event) => update({
        assignmentType: event.target.value,
        durationMinutes: event.target.value === 'HOMEWORK' ? null : value.durationMinutes ?? 45,
      })}>
        <Radio.Button value="HOMEWORK">Bài tập</Radio.Button>
        <Radio.Button value="EXAM">Kiểm tra</Radio.Button>
      </Radio.Group>
    </fieldset>
    <label>Tiêu đề bài tập
      <Input aria-required="true" value={value.title} maxLength={180} status={errors.title ? 'error' : undefined} onChange={(event) => update({ title: event.target.value })} />
      {errors.title && <small>{errors.title}</small>}
    </label>
    <label>Mô tả <small>(không bắt buộc)</small>
      <Input.TextArea rows={3} maxLength={1000} showCount value={value.description} onChange={(event) => update({ description: event.target.value })} />
    </label>
    <label>Lớp áp dụng<Input value={className} readOnly /></label>
    <label>Buổi học liên quan <small>(không bắt buộc)</small>
      <Select
        allowClear
        showSearch
        loading={sessionsLoading}
        value={value.sessionId}
        placeholder={sessionsLoading ? 'Đang tải buổi học…' : sessionsError ? 'Không thể tải buổi học' : sessions.length ? 'Chọn buổi học' : 'Lớp chưa có buổi học phù hợp'}
        disabled={sessionsLoading || Boolean(sessionsError) || sessions.length === 0}
        optionFilterProp="label"
        options={sessions.map((session) => ({ value: session.sessionId, label: sessionLabel(session) }))}
        onChange={(sessionId) => update({ sessionId: sessionId ?? null })}
      />
      {sessionsError && <small>{sessionsError}</small>}
    </label>
    <div className="teacher-assignment-workflow__settings-time">
      {value.assignmentType === 'EXAM' && <label>Thời gian làm bài (phút) <span aria-hidden="true">*</span>
        <InputNumber min={1} precision={0} value={value.durationMinutes} status={errors.durationMinutes ? 'error' : undefined} onChange={(durationMinutes) => update({ durationMinutes })} />
        {errors.durationMinutes && <small>{errors.durationMinutes}</small>}
      </label>}
      <label>Hạn nộp {value.assignmentType === 'HOMEWORK' ? <span aria-hidden="true">*</span> : <small>(không bắt buộc)</small>}
        <DatePicker showTime value={value.deadline ? dayjs(value.deadline) : null} status={errors.deadline ? 'error' : undefined} disabledDate={(date) => date.endOf('day').isBefore(dayjs())} onChange={(date) => update({ deadline: date?.toISOString() ?? null, allowLateSubmission: date ? value.allowLateSubmission : false })} />
        {errors.deadline && <small>{errors.deadline}</small>}
      </label>
    </div>
    <div className="teacher-assignment-workflow__attachment"><FileTextOutlined /><span><small>Tệp đề gốc</small><strong title={originalFileName}>{originalFileName}</strong></span></div>
    <label className="teacher-assignment-workflow__late-switch">
      <Switch checked={Boolean(value.deadline) && value.allowLateSubmission} disabled={!value.deadline} onChange={(allowLateSubmission) => update({ allowLateSubmission })} />
      <span><strong>Cho phép học sinh nộp muộn</strong><i aria-hidden="true">·</i><small><CalendarOutlined /> Chỉ áp dụng khi bài có hạn nộp.</small></span>
    </label>
  </div>
}
