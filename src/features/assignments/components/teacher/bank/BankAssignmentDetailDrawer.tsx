import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Drawer, Empty, Skeleton, Tag } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { materialsApi } from '../../../api/assignmentBank.api'
import { materialsQueryKeys } from '../../../hooks/bank/materialQueryKeys'
import type { MaterialFile } from '../../../types/assignmentBank.types'
import { formatDate } from '../../../utils/assignmentBank.utils'

const TYPE_LABEL: Record<string, string> = {
  MCQ: 'Trắc nghiệm',
  TRUE_FALSE: 'Đúng / Sai',
  SHORT_ANSWER: 'Trả lời ngắn',
  ESSAY: 'Tự luận',
}

const LETTERS = 'ABCDEFGH'

interface Props {
  file: MaterialFile | null
  onClose: () => void
  onReuse: (file: MaterialFile) => void
  onRemove: (file: MaterialFile) => void
}

/** "Xem chi tiết" of a bank assignment: every question with its answer, and every time it was given again. */
export function BankAssignmentDetailDrawer({ file, onClose, onReuse, onRemove }: Props) {
  const detail = useQuery({
    queryKey: materialsQueryKeys.detail(file?.assignmentId ?? 'none'),
    queryFn: ({ signal }) => materialsApi.getBankDetail(file!.assignmentId, signal),
    enabled: Boolean(file),
  })
  const data = detail.data

  return (
    <Drawer
      open={Boolean(file)}
      title={file?.title ?? 'Chi tiết bài tập'}
      size="large"
      onClose={onClose}
      destroyOnHidden
      extra={
        file && (
          <span className="bank-detail__actions">
            <Button danger onClick={() => onRemove(file)}>
              Gỡ khỏi kho
            </Button>
            <Button type="primary" onClick={() => onReuse(file)}>
              Giao lại
            </Button>
          </span>
        )
      }
    >
      {detail.isLoading ? (
        <Skeleton active />
      ) : detail.isError ? (
        <Alert type="error" showIcon message={getApiErrorMessage(detail.error, 'Không tải được bài tập.')} />
      ) : data ? (
        <div className="bank-detail">
          <p className="bank-detail__meta">
            {data.isExam ? <Tag color="blue">Bài kiểm tra</Tag> : <Tag>Bài tập</Tag>}
            <span>Lớp gốc: {data.className ?? '—'}</span>
            <span>{data.questions.length} câu</span>
            {data.totalScore != null && <span>{data.totalScore} điểm</span>}
            {data.durationMinutes != null && <span>{data.durationMinutes} phút</span>}
            <span>Tạo ngày {formatDate(data.createdAt)}</span>
          </p>
          {data.description && <p className="bank-detail__description">{data.description}</p>}

          <section aria-label="Lịch sử giao lại" className="bank-detail__section">
            <h3>Đã giao lại {data.reuses.length} lần</h3>
            {data.reuses.length === 0 ? (
              <p className="bank-detail__muted">Chưa giao lại cho buổi học nào khác.</p>
            ) : (
              <ul className="bank-detail__reuses">
                {data.reuses.map((r) => (
                  <li key={r.assignmentId}>
                    <b>{r.className ?? 'Lớp đã xoá'}</b>
                    {r.sessionStart && <span> · buổi {formatDate(r.sessionStart)}</span>}
                    {r.deadline && <span> · hạn {formatDate(r.deadline)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Câu hỏi" className="bank-detail__section">
            <h3>Câu hỏi</h3>
            {data.questions.length === 0 ? (
              <Empty description="Bài này không có câu hỏi." />
            ) : (
              <ol className="bank-detail__questions">
                {data.questions.map((q) => (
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
                            <b>{q.questionType === 'TRUE_FALSE' ? `${String.fromCharCode(97 + i)})` : `${LETTERS[i] ?? i + 1}.`}</b>
                            <AssignmentRichContent content={o.content} />
                            {o.isCorrect && <Tag color="green">{q.questionType === 'TRUE_FALSE' ? 'Đúng' : 'Đáp án'}</Tag>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      ) : null}
    </Drawer>
  )
}
