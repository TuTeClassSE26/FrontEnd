import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, DatePicker, Empty, Input, InputNumber, Modal, Select, Skeleton, Tag } from 'antd'
import dayjs from 'dayjs'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { teacherAssignmentsPath } from '@/shared/constants/routes'
import { materialsApi } from '../../../api/assignmentBank.api'
import { materialsQueryKeys } from '../../../hooks/bank/materialQueryKeys'
import type { BankReuseSession, MaterialFile, ReusedAssignment } from '../../../types/assignmentBank.types'

const errorMessages = {
  SESSION_CLASS_MISMATCH: 'Chỉ giao lại được cho lớp cùng khối, cùng môn với bài gốc.',
  SESSION_NOT_AVAILABLE: 'Buổi học này đã bắt đầu hoặc không còn mở. Hãy chọn buổi khác.',
  SESSION_NOT_FOUND: 'Buổi học không còn tồn tại.',
  INVALID_DEADLINE: 'Hạn làm bài phải ở thời điểm tương lai.',
  ASSIGNMENT_NOT_IN_BANK: 'Bài tập này không còn trong Kho.',
}

const sessionLabel = (s: BankReuseSession) =>
  `${dayjs(s.startDateTime).format('ddd DD/MM/YYYY HH:mm')}${s.lessonTitle ? ` · ${s.lessonTitle}` : ''}`

/** Pure, exported for tests: why the form cannot be sent yet, or null. */
export function reuseFormError(form: { sessionId: string | null; deadline: string | null }, now = dayjs()): string | null {
  if (!form.sessionId) return 'Chọn buổi học.'
  if (!form.deadline) return 'Chọn hạn làm bài.'
  if (!dayjs(form.deadline).isAfter(now)) return 'Hạn làm bài phải ở thời điểm tương lai.'
  return null
}

interface Props {
  file: MaterialFile | null
  onClose: () => void
}

/**
 * "Giao lại": gives a bank assignment again to a session of a class with the same subject and grade. The server makes
 * an independent copy (own attempts and grades) and notifies the students; the original stays untouched.
 */
export function ReuseBankAssignmentModal({ file, onClose }: Props) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const assignmentId = file?.assignmentId ?? 'none'
  const targets = useQuery({
    queryKey: materialsQueryKeys.reuseTargets(assignmentId),
    queryFn: ({ signal }) => materialsApi.getReuseTargets(assignmentId, signal),
    enabled: Boolean(file),
  })
  const detail = useQuery({
    queryKey: materialsQueryKeys.detail(assignmentId),
    queryFn: ({ signal }) => materialsApi.getBankDetail(assignmentId, signal),
    enabled: Boolean(file),
  })
  const [classId, setClassId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [deadline, setDeadline] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null | undefined>(undefined)
  const [title, setTitle] = useState<string | undefined>(undefined)
  const [error, setError] = useState('')
  const [done, setDone] = useState<ReusedAssignment | null>(null)

  const classes = targets.data ?? []
  const chosenClass = classes.find((c) => c.classId === classId) ?? null
  const durationValue = duration === undefined ? (detail.data?.durationMinutes ?? null) : duration
  const titleValue = title ?? file?.title ?? ''

  const reuse = useMutation({ mutationFn: materialsApi.reuse })

  async function submit() {
    if (!file) return
    const problem = reuseFormError({ sessionId, deadline })
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    try {
      const result = await reuse.mutateAsync({
        assignmentId: file.assignmentId,
        sessionId: sessionId!,
        deadline: deadline!,
        durationMinutes: durationValue,
        title: titleValue.trim() || null,
      })
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all })
      setDone(result)
      void message.success('Đã giao lại bài tập.')
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Không giao lại được bài tập.', errorMessages))
    }
  }

  return (
    <Modal
      open={Boolean(file)}
      title={`Giao lại: ${file?.title ?? ''}`}
      okText={done ? 'Đóng' : 'Giao bài'}
      cancelText="Huỷ"
      cancelButtonProps={done ? { style: { display: 'none' } } : undefined}
      confirmLoading={reuse.isPending}
      onOk={() => (done ? onClose() : void submit())}
      onCancel={onClose}
      destroyOnHidden
      centered
    >
      {done ? (
        <Alert
          type="success"
          showIcon
          message={`Đã giao "${done.title}" (${done.questionCount} câu) cho ${chosenClass?.className ?? 'lớp đã chọn'}.`}
          description={
            <>
              Học sinh đã được thông báo. <Link to={teacherAssignmentsPath(done.classId)}>Xem bài tập của lớp</Link>
            </>
          }
        />
      ) : targets.isLoading ? (
        <Skeleton active />
      ) : targets.isError ? (
        <Alert type="error" showIcon message={getApiErrorMessage(targets.error, 'Không tải được danh sách lớp.')} />
      ) : classes.length === 0 ? (
        <Empty description="Bạn chưa có lớp nào cùng khối, cùng môn với bài này." />
      ) : (
        <div className="bank-reuse">
          <p className="bank-detail__muted">
            Hệ thống tạo một bản riêng cho buổi học được chọn (bài làm và điểm tách biệt), bài gốc giữ nguyên. Chỉ hiện lớp
            cùng khối, cùng môn.
          </p>
          <label className="bank-reuse__field">
            <span>Lớp</span>
            <Select
              aria-label="Lớp"
              placeholder="Chọn lớp"
              value={classId ?? undefined}
              onChange={(value: string) => {
                setClassId(value)
                setSessionId(null)
              }}
              options={classes.map((c) => ({
                value: c.classId,
                label: (
                  <span>
                    {c.className} {c.isOriginalClass && <Tag>Lớp gốc</Tag>}
                  </span>
                ),
              }))}
            />
          </label>
          <label className="bank-reuse__field">
            <span>Buổi học</span>
            <Select
              aria-label="Buổi học"
              placeholder={chosenClass ? 'Chọn buổi học' : 'Chọn lớp trước'}
              disabled={!chosenClass}
              value={sessionId ?? undefined}
              onChange={setSessionId}
              notFoundContent="Lớp chưa có buổi học sắp tới (trong 180 ngày)."
              options={(chosenClass?.sessions ?? []).map((s) => ({ value: s.sessionId, label: sessionLabel(s) }))}
            />
          </label>
          <label className="bank-reuse__field">
            <span>Hạn làm bài</span>
            <DatePicker
              aria-label="Hạn làm bài"
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              value={deadline ? dayjs(deadline) : null}
              disabledDate={(d) => d.isBefore(dayjs(), 'day')}
              onChange={(value) => setDeadline(value?.toISOString() ?? null)}
            />
          </label>
          <label className="bank-reuse__field">
            <span>Thời lượng (phút)</span>
            <InputNumber
              aria-label="Thời lượng làm bài"
              min={1}
              precision={0}
              placeholder="Không giới hạn"
              value={durationValue}
              onChange={(value) => setDuration(typeof value === 'number' ? value : null)}
            />
          </label>
          <label className="bank-reuse__field">
            <span>Tên bài khi giao</span>
            <Input aria-label="Tên bài khi giao" maxLength={255} value={titleValue} onChange={(e) => setTitle(e.target.value)} />
          </label>
          {error && <Alert type="error" showIcon message={error} />}
        </div>
      )}
    </Modal>
  )
}
