import { ExclamationCircleFilled } from '@ant-design/icons'
import { Popover } from 'antd'
import { useEffect, useState } from 'react'

const AUTO_HIDE_MS = 6000
const MAX_LISTED = 4

interface EmptyAnswer {
  student: string
  question: number
}

interface Props {
  severity: 'error' | 'warning'
  state: 'failed' | 'unknown'
  reason?: string
  emptyAnswers: EmptyAnswer[]
}

function NoticeContent({ state, reason, emptyAnswers }: Omit<Props, 'severity'>) {
  const byStudent = new Map<string, number[]>()
  emptyAnswers.forEach(({ student, question }) => {
    byStudent.set(student, [...(byStudent.get(student) ?? []), question])
  })
  const listed = [...byStudent.entries()].slice(0, MAX_LISTED)
  const rest = byStudent.size - listed.length

  return (
    <div className="batch-ai-notice__content">
      <strong>
        {state === 'unknown'
          ? 'Chưa xác định được kết quả chấm AI'
          : 'Chấm AI chưa hoàn tất'}
      </strong>
      {reason ? (
        <p>
          <b>Nguyên nhân:</b> {reason}
        </p>
      ) : state === 'unknown' ? (
        <p>
          <b>Nguyên nhân:</b> Hệ thống chưa nhận được phản hồi cuối cùng từ AI
          trong thời gian chờ.
        </p>
      ) : null}
      {listed.length > 0 && (
        <div>
          <b>Bài làm trống / không đọc được:</b>
          <ul>
            {listed.map(([student, questions]) => (
              <li key={student}>
                {student} — câu {questions.join(', ')}
              </li>
            ))}
          </ul>
          {rest > 0 && <small>và {rest} học sinh khác</small>}
        </div>
      )}
      <p>
        <b>Cách xử lý:</b>{' '}
        {listed.length > 0
          ? 'Chấm thủ công các câu trên, các bài còn lại có thể bấm "Chấm tự động cả lớp" để chạy lại.'
          : 'Bấm "Chấm tự động cả lớp" để chạy lại. Điểm đã chấm trước đó được giữ nguyên.'}
      </p>
    </div>
  )
}

/** Compact status chip in the page header (never shifts action buttons); details auto-hide and reopen on click. */
export function BatchAiStatusNotice({
  severity,
  state,
  reason,
  emptyAnswers,
}: Props) {
  const [open, setOpen] = useState(true)
  const signature = `${severity}|${state}|${reason ?? ''}`

  useEffect(() => {
    setOpen(true)
    const timer = window.setTimeout(() => setOpen(false), AUTO_HIDE_MS)
    return () => window.clearTimeout(timer)
  }, [signature])

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={['hover', 'click']}
      mouseLeaveDelay={0.2}
      classNames={{ root: 'batch-ai-popover' }}
      placement="bottomLeft"
      content={
        <NoticeContent
          state={state}
          reason={reason}
          emptyAnswers={emptyAnswers}
        />
      }
    >
      <button
        type="button"
        className={`batch-ai-notice is-${severity}`}
        aria-label="Xem chi tiết trạng thái chấm AI"
      >
        <ExclamationCircleFilled aria-hidden />
        <span>{state === 'unknown' ? 'Chưa rõ kết quả AI' : 'Chấm AI lỗi'}</span>
        <u>Chi tiết</u>
      </button>
    </Popover>
  )
}
