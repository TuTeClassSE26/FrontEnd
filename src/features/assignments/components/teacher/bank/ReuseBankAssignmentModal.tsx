import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, DatePicker, Empty, Input, InputNumber, Modal, Select, Skeleton, Tag } from 'antd'
import dayjs from 'dayjs'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { teacherAssignmentsPath, teacherAssignmentWorkflowPath } from '@/shared/constants/routes'
import { trackAssignmentImportJob } from '../../../services/assignmentImportJobStorage'
import { materialsApi } from '../../../api/assignmentBank.api'
import { materialsQueryKeys } from '../../../hooks/bank/materialQueryKeys'
import type { BankDraft, BankReuseSession, MaterialFile, ReusedAssignment } from '../../../types/assignmentBank.types'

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

const TYPE_LABEL: Record<string, string> = { MCQ: 'Trắc nghiệm', TRUE_FALSE: 'Đúng / Sai', ESSAY: 'Tự luận' }

interface Props {
  file: MaterialFile | null
  onClose: () => void
  /** Opened from a session's "Từ ngân hàng đề": the class and session to give it to (used when they fit this assignment). */
  presetClassId?: string | null
  presetSessionId?: string | null
}

/**
 * "Giao lại": gives a bank assignment again to a session of a class with the same subject and grade. The server makes
 * an independent copy (own attempts and grades) and notifies the students; the original stays untouched.
 */
export function ReuseBankAssignmentModal({ file, onClose, presetClassId = null, presetSessionId = null }: Props) {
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
  const [pickedClassId, setClassId] = useState<string | null>(null)
  const [pickedSessionId, setSessionId] = useState<string | null>(null)
  /** "form" asks for the class, session and deadline; "review" shows the whole assignment before it is published. */
  const [step, setStep] = useState<'form' | 'review'>('form')
  const [pickedDeadline, setDeadline] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null | undefined>(undefined)
  const [title, setTitle] = useState<string | undefined>(undefined)
  const [error, setError] = useState('')
  const [done, setDone] = useState<ReusedAssignment | null>(null)

  const classes = targets.data ?? []
  // The preset only counts when the server lists that class and session for this assignment (same subject and grade).
  const presetClass = classes.find((c) => c.classId === presetClassId) ?? null
  const presetSession = presetClass?.sessions.find((x) => x.sessionId === presetSessionId) ?? null
  // Class: the preset, or the only one there is. Session: the preset, else the next one of the class. Deadline: the end of
  // the session, like the other ways to create. Everything stays editable.
  const classId = pickedClassId ?? presetClass?.classId ?? (classes.length === 1 ? classes[0].classId : null)
  const chosenClass = classes.find((c) => c.classId === classId) ?? null
  const nextSession = [...(chosenClass?.sessions ?? [])].sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))[0] ?? null
  const sessionId = pickedSessionId ?? (pickedClassId ? null : (presetSession?.sessionId ?? nextSession?.sessionId ?? null))
  const durationValue = duration === undefined ? (detail.data?.durationMinutes ?? null) : duration
  const titleValue = title ?? file?.title ?? ''

  const reuse = useMutation({ mutationFn: materialsApi.reuse })
  const draftMutation = useMutation({ mutationFn: materialsApi.createDraft })
  const navigate = useNavigate()

  /** A draft the teacher can edit in the exam editor; nothing reaches students until it is published from there. */
  async function createDraft() {
    if (!file) return
    if (!sessionId) {
      setError('Chọn buổi học.')
      return
    }
    setError('')
    try {
      const draft: BankDraft = await draftMutation.mutateAsync({
        assignmentId: file.assignmentId, sessionId, title: titleValue.trim() || null,
      })
      trackAssignmentImportJob({
        jobId: draft.jobId, examName: draft.title, classId: draft.classId, sessionId: draft.sessionId,
        subjectId: draft.subjectId, gradeId: draft.gradeId, originalFileName: 'bank', createdAt: new Date().toISOString(),
      })
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all })
      if (draft.visualCount > 0)
        void message.warning(`${draft.visualCount} câu có hình minh hoạ AI chưa được sao chép, bạn thêm lại trong trình soạn nếu cần.`)
      onClose()
      navigate(teacherAssignmentWorkflowPath(draft.jobId, draft.classId))
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Không tạo được bản nháp.', errorMessages))
    }
  }

  const chosenSession = chosenClass?.sessions.find((x) => x.sessionId === sessionId) ?? null
  const deadline = pickedDeadline ?? chosenSession?.endDateTime ?? null

  function goReview() {
    const problem = reuseFormError({ sessionId, deadline })
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    setStep('review')
  }

  async function submit() {
    if (!file) return
    const problem = reuseFormError({ sessionId, deadline })
    if (problem) {
      setError(problem)
      setStep('form')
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
      width={step === 'review' ? 760 : undefined}
      footer={
        done ? (
          <Button type="primary" onClick={onClose}>Đóng</Button>
        ) : step === 'review' ? (
          <>
            <Button disabled={reuse.isPending} onClick={() => setStep('form')}>Quay lại chỉnh</Button>
            <Button type="primary" loading={reuse.isPending} onClick={() => void submit()}>Công bố cho học sinh</Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Huỷ</Button>
            <Button disabled={draftMutation.isPending} onClick={goReview}>Xem lại đề</Button>
            <Button type="primary" loading={draftMutation.isPending} onClick={() => void createDraft()}>
              Tạo bản nháp để chỉnh sửa
            </Button>
          </>
        )
      }
      onCancel={() => (step === 'review' && !done && !reuse.isPending ? setStep('form') : onClose())}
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
      ) : step === 'review' ? (
        <div className="bank-reuse">
          <Alert
            type="warning"
            showIcon
            message="Xem lại trước khi công bố"
            description="Khi bấm “Công bố cho học sinh”, bài được giao ngay và học sinh nhận thông báo."
          />
          <p className="bank-detail__meta">
            <span>Lớp: <b>{chosenClass?.className}</b></span>
            {chosenSession && <span>Buổi: <b>{sessionLabel(chosenSession)}</b></span>}
            <span>Hạn: <b>{dayjs(deadline).format('DD/MM/YYYY HH:mm')}</b></span>
            <span>Thời lượng: <b>{durationValue ? `${durationValue} phút` : 'Không giới hạn'}</b></span>
          </p>
          <h3>{titleValue.trim() || file?.title}</h3>
          {detail.isLoading ? (
            <Skeleton active />
          ) : detail.isError ? (
            <Alert type="error" showIcon message={getApiErrorMessage(detail.error, 'Không tải được nội dung đề.')} />
          ) : (
            <>
              <p className="bank-detail__muted">
                {detail.data?.questions.length ?? 0} câu{detail.data?.totalScore != null ? ` · ${detail.data.totalScore} điểm` : ''}
              </p>
              <ol className="bank-detail__questions" style={{ maxHeight: '50vh', overflow: 'auto' }}>
                {(detail.data?.questions ?? []).map((q) => (
                  <li key={q.questionId} className="bank-detail__question">
                    <div className="bank-detail__question-head">
                      <Tag>{TYPE_LABEL[q.questionType] ?? q.questionType}</Tag>
                      <span className="bank-detail__muted">{q.score} điểm</span>
                    </div>
                    <AssignmentRichContent content={q.content} />
                    {q.options.length > 0 && (
                      <ul className="bank-detail__options">
                        {q.options.map((o, i) => (
                          <li key={i} className={o.isCorrect ? 'is-correct' : undefined}>
                            <b>{q.questionType === 'TRUE_FALSE' ? `${String.fromCharCode(97 + i)})` : `${String.fromCharCode(65 + i)}.`}</b>
                            <AssignmentRichContent content={o.content} />
                            {o.isCorrect && <Tag color="green">{q.questionType === 'TRUE_FALSE' ? 'Đúng' : 'Đáp án'}</Tag>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
          {error && <Alert type="error" showIcon message={error} />}
        </div>
      ) : (
        <div className="bank-reuse">
          <p className="bank-detail__muted">
            Bài gốc luôn giữ nguyên, bài giao có bài làm và điểm riêng. Chỉ hiện lớp cùng khối, cùng môn.
            <br />
            <b>Tạo bản nháp</b>: mở đề trong trình soạn để sửa câu hỏi, đặt hạn và công bố sau.
            <br />
            <b>Xem lại đề</b>: giữ nguyên đề, đặt hạn rồi công bố ngay.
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
