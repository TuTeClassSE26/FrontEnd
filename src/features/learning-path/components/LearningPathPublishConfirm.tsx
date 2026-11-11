import { LearningPathModal } from './LearningPathModal'

interface Props {
  /** Who gets the plan, e.g. "Lớp 9A1" or "Nguyễn Văn A". */
  audience: string
  weeks: number
  sessions: number
  tasks: number
  /** False while the plan still has a blocking problem; the teacher can go back but not approve. */
  ready: boolean
  /** True once the plan has been approved: the dialog then only confirms it. */
  done: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Last confirmation before the plan is approved and handed to the students. */
export function LearningPathPublishConfirm({ audience, weeks, sessions, tasks, ready, done, onCancel, onConfirm }: Props) {
  const title = done ? 'Đã duyệt lộ trình' : 'Duyệt và giao lộ trình?'
  return (
    <LearningPathModal centered title={title} width={440} onClose={onCancel}>
      <div role="alertdialog" aria-label={title} className="lp-m-alert">
        {done ? (
          <p>Lộ trình đã được duyệt. Bản demo chỉ lưu trên trình duyệt này, chưa gửi tới học sinh.</p>
        ) : (
          <>
            <dl className="lp-m-publish-facts">
              <div>
                <dt>Giao cho</dt>
                <dd>{audience}</dd>
              </div>
              <div>
                <dt>Khối lượng</dt>
                <dd>
                  {weeks} tuần · {sessions} buổi · {tasks} nhiệm vụ
                </dd>
              </div>
            </dl>
            <p>
              {ready
                ? 'Học sinh sẽ nhận được lộ trình này sau khi bạn xác nhận. Bạn không thể chỉnh sửa lại bằng bước này.'
                : 'Kế hoạch cần kiểm tra thêm trước khi giao. Hãy quay lại để sửa các phần còn thiếu.'}
            </p>
          </>
        )}
        <div className="lp-m-alert-actions">
          {done ? (
            <button type="button" className="lp-m-btn is-primary" onClick={onCancel}>
              Đóng
            </button>
          ) : (
            <>
              <button type="button" className="lp-m-btn" onClick={onCancel}>
                Quay lại chỉnh
              </button>
              <button type="button" className="lp-m-btn is-primary" disabled={!ready} onClick={onConfirm}>
                Duyệt và giao
              </button>
            </>
          )}
        </div>
      </div>
    </LearningPathModal>
  )
}
