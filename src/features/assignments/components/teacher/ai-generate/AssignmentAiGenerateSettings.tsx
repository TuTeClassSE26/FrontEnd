import { Alert, Button, Input, Select, Spin } from 'antd'
import { RobotOutlined } from '@ant-design/icons'
import { AiCreditEstimate, type useAiCreditEstimate } from '@/features/subscriptions'
import type { AssignmentAiGenerateFormProps } from './AssignmentAiGenerateForm'

interface AssignmentAiGenerateSettingsProps {
  form: AssignmentAiGenerateFormProps
  examName: string
  onExamNameChange: (name: string) => void
  sessionId: string | null
  onSessionChange: (sessionId: string) => void
  creditEstimate: ReturnType<typeof useAiCreditEstimate>
  canSubmit: boolean
  onSubmit: () => void
}

/** Step 2 of "Tạo đề bằng AI": exam name, class, session, and the submit button with its credit cost. */
export function AssignmentAiGenerateSettings({
  form,
  examName,
  onExamNameChange,
  sessionId,
  onSessionChange,
  creditEstimate,
  canSubmit,
  onSubmit,
}: AssignmentAiGenerateSettingsProps) {
  return (
    <section className="teacher-exam-import__settings-card">
      <header><span>2</span><div><h2>Thông tin bài tập</h2><p>Thông tin môn và khối được lấy theo lớp đã chọn.</p></div></header>
      <label>Tên bài tập
        <Input value={examName} maxLength={255} placeholder="Ví dụ: Kiểm tra chương 1" onChange={(event) => onExamNameChange(event.target.value)} />
      </label>
      <label>Lớp áp dụng
        <Select
          loading={form.isLoadingClasses}
          value={form.selectedClassId ?? undefined}
          placeholder="Chọn lớp học"
          options={form.classes.map((item) => ({ value: item.classId, label: item.className }))}
          onChange={form.onClassChange}
        />
      </label>
      <label>Buổi học
        <Select
          loading={form.isLoadingSessions}
          value={sessionId ?? undefined}
          placeholder={form.selectedClassId ? 'Chọn buổi học tương lai' : 'Chọn lớp trước'}
          disabled={!form.selectedClassId || form.isLoadingSessions}
          options={form.sessions.map((session) => ({
            value: session.sessionId,
            label: `${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))} · ${session.subjectName ?? session.className}`,
          }))}
          onChange={onSessionChange}
        />
      </label>
      {form.sessionErrorMessage && <small className="teacher-exam-import__field-error">{form.sessionErrorMessage}</small>}
      {form.selectedClassId && !form.isLoadingSessions && form.sessions.length === 0 && (
        <small className="teacher-exam-import__field-note">Lớp này chưa có buổi học tương lai để tạo đề.</small>
      )}
      <div className="teacher-exam-import__readonly-grid">
        <label>Môn học
          <Input value={form.classDetail?.subject.subjectName ?? ''} readOnly placeholder={form.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} />
        </label>
        <label>Khối
          <Input
            value={form.gradeLevelLabel}
            readOnly
            status={form.gradeLevelError ? 'error' : undefined}
            placeholder={form.isLoadingClassDetail || form.isLoadingGradeLevels
              ? 'Đang tải...'
              : form.selectedClassId
                ? 'Không xác định khối lớp'
                : 'Chọn lớp trước'}
          />
          {form.gradeLevelError && <small className="teacher-exam-import__field-error">{form.gradeLevelError}</small>}
        </label>
      </div>
      {form.errorMessage && (
        <Alert type="error" showIcon message="Không thể tạo đề bằng AI" description={form.errorMessage} />
      )}
      <AiCreditEstimate estimate={creditEstimate.estimate} />
      <Button
        type="primary"
        size="large"
        icon={form.isSubmitting ? <Spin size="small" /> : <RobotOutlined />}
        disabled={!canSubmit || creditEstimate.insufficient}
        onClick={onSubmit}
      >
        {form.isSubmitting ? 'Đang gửi yêu cầu...' : 'Tạo đề bằng AI'}
      </Button>
    </section>
  )
}
