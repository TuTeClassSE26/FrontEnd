import { DownOutlined, EditOutlined } from '@ant-design/icons'
import type { Draft, Lesson } from '../types/learningPath.types'
import { missingQuestions, planDateRange, sessionSlots } from '../utils/planMetrics'
import { Button } from './LearningPathButton'

interface Props {
  draft: Draft
  selected: Lesson[]
  sessions: number
  tasks: number
  planReady: boolean
  published: boolean
  onEdit: (lessonId: number) => void
  onSave: () => void
  onPublish: () => void
  onBack: () => void
}

const formatDay = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })

const chapterName = (lesson?: Lesson) => lesson?.chapter.split('·').at(-1)?.trim()

export function LearningPathReview({
  draft,
  selected,
  sessions,
  tasks,
  planReady,
  published,
  onEdit,
  onSave,
  onPublish,
  onBack,
}: Props) {
  const weeks = Array.from({ length: draft.weeks }, (_, index) => {
    const number = index + 1
    const slots = sessionSlots(draft, number).map(slot => ({
      slot,
      missing: slot.tasks.reduce((sum, task) => sum + missingQuestions(task), 0),
      overload: slot.minutes > slot.capacity,
    }))
    return {
      number,
      title: chapterName(selected.find(item => item.week === number)) ?? 'Chưa phân bổ',
      slots,
      flagged: slots.filter(item => item.missing > 0 || item.overload).length,
      empty: slots.length === 0,
      taskCount: slots.reduce((sum, item) => sum + item.slot.tasks.length, 0),
    }
  })
  const warnings = weeks.reduce((sum, week) => sum + week.flagged + (week.empty ? 1 : 0), 0)
  const range = planDateRange(draft.start, draft.weeks, draft.weekdays)
  const enabledRewards = draft.rewards?.filter(item => item.enabled !== false).length ?? 0
  const facts: [string, string][] = [
    [
      draft.purpose === 'personal' ? 'Học sinh' : 'Đối tượng',
      draft.purpose === 'personal' ? `${draft.student} · ${draft.className}` : `${draft.audience} ${draft.className}`,
    ],
    ['Môn · Chủ đề', [draft.subject, chapterName(selected.find(item => item.week === 1))].filter(Boolean).join(' · ')],
    ['Thời gian', range ? `${formatDay(draft.start)} → ${range.last}` : `Bắt đầu ${formatDay(draft.start)}`],
    ['Khối lượng', `${sessions} buổi · ${tasks} nhiệm vụ`],
    ['Phần thưởng', draft.reward ? `${enabledRewards} đang bật` : 'Chưa bật'],
  ]

  return (
    <div className="lp-rv">
      <section className="lp-rv-weeks" aria-label="Xem trước lộ trình học sinh nhận được">
        {weeks.map(week => (
          <details
            key={week.number}
            className={`lp-rv-week ${week.empty ? 'is-empty' : week.flagged ? 'is-warn' : ''}`}
            open={week.number === 1}
          >
            <summary>
              <b>
                Tuần {week.number} · {week.title}
              </b>
              {week.flagged > 0 && <span className="lp-rv-flag">{week.flagged} cần xem</span>}
              <small>
                {week.slots.length} buổi · {week.taskCount} nv
              </small>
              <DownOutlined className="lp-rv-chevron" aria-hidden="true" />
            </summary>
            {!week.empty && (
              <div className="lp-rv-sessions">
                {week.slots.map(({ slot, missing, overload }) => (
                  <article key={slot.key} className={`lp-rv-session ${missing > 0 || overload ? 'is-warn' : ''}`}>
                    <header>
                      <span className="lp-rv-num">{slot.number}</span>
                      <div>
                        <strong>{slot.title}</strong>
                        <small>
                          {slot.dayLabel}
                          <span className={overload ? 'is-over' : ''}>
                            {slot.minutes}/{slot.capacity} phút
                          </span>
                        </small>
                      </div>
                      <button
                        type="button"
                        aria-label={`Sửa buổi ${slot.number} tuần ${week.number}`}
                        onClick={() => onEdit(slot.lesson.id)}
                      >
                        <EditOutlined aria-hidden="true" />
                      </button>
                    </header>
                    <ul>
                      {slot.tasks.length === 0 && (
                        <li>
                          <span>Chưa có nhiệm vụ</span>
                          <em className="is-missing">Chưa có</em>
                        </li>
                      )}
                      {slot.tasks.map(task => {
                        const lack = missingQuestions(task)
                        return (
                          <li key={task.id}>
                              <span>{task.title}</span>
                            <em className={lack > 0 ? 'is-missing' : 'is-full'}>
                              {lack > 0 ? `Thiếu ${lack} câu` : 'Đủ câu'}
                            </em>
                          </li>
                        )
                      })}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </details>
        ))}
      </section>

      <aside className="lp-rv-side">
        <dl className="lp-rv-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className={`lp-rv-status ${!planReady ? 'is-blocked' : warnings > 0 ? 'is-warn' : 'is-ok'}`} role="status">
          <p>
            {!planReady ? (
              'Kế hoạch cần kiểm tra thêm trước khi giao.'
            ) : warnings > 0 ? (
              <>
                Có <b>{warnings} cảnh báo</b> — lộ trình vẫn có thể giao được.
              </>
            ) : (
              'Lộ trình đã sẵn sàng để giao.'
            )}
          </p>
        </div>
        <Button kind="primary" disabled={!planReady} onClick={onPublish}>
          Phê duyệt và giao
        </Button>
        <div className="lp-rv-actions">
          <Button onClick={onSave}>Lưu bản nháp</Button>
          <button type="button" onClick={onBack}>
            ← Quay lại
          </button>
        </div>
        <p className="lp-rv-note">Bản demo chỉ lưu nháp trên trình duyệt; chưa gửi tới học sinh.</p>
        {published && (
          <p className="lp-publish-state" role="status">
            Đã lưu bản nháp demo. Chưa học sinh nào nhận được lộ trình.
          </p>
        )}
      </aside>
    </div>
  )
}
