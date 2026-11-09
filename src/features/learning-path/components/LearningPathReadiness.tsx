import type { Draft } from '../types/learningPath.types'

interface Props {
  draft: Draft
  onEdit: (lessonId: number, tab: 'content' | 'schedule' | 'tasks') => void
}

export function LearningPathReadiness({ draft, onEdit }: Props) {
  const selected = draft.lessons.filter(lesson => lesson.selected)
  const missingTasks = selected.find(lesson => lesson.tasks.length === 0)
  const missingTopics = selected.find(lesson => !lesson.topics?.some(topic => topic.selected))
  const weeklyLimit = draft.sessionsPerWeek ?? 7
  const overloadedWeek = Array.from({ length: draft.weeks }, (_, index) => index + 1).find(
    week =>
      selected.filter(lesson => lesson.week === week).reduce((sum, lesson) => sum + lesson.sessions, 0) > weeklyLimit,
  )
  const recipientReady =
    draft.purpose === 'personal' ? !!draft.student : draft.audience === 'Cả lớp' || draft.groupMembers.length > 0
  const checks = [
    { label: 'Đã xác định người nhận, môn học và mục tiêu', ok: recipientReady && !!draft.subject && !!draft.goal },
    {
      label: 'Bài học có topic được chọn',
      ok: selected.length > 0 && !missingTopics,
      edit: missingTopics ? () => onEdit(missingTopics.id, 'content') : undefined,
    },
    {
      label: 'Mỗi bài học có ít nhất một nhiệm vụ',
      ok: selected.length > 0 && !missingTasks,
      edit: missingTasks ? () => onEdit(missingTasks.id, 'tasks') : undefined,
    },
    {
      label: `Khối lượng mỗi tuần không quá ${weeklyLimit} buổi`,
      ok: !overloadedWeek,
      edit: overloadedWeek
        ? () => onEdit(selected.find(lesson => lesson.week === overloadedWeek)?.id ?? selected[0]?.id ?? 1, 'schedule')
        : undefined,
    },
  ]
  return (
    <section className="lp-card lp-readiness" aria-label="Kiểm tra kế hoạch">
      <div className="lp-readiness-head">
        <div>
          <span className="lp-number">✓</span>
          <h2>Kiểm tra trước khi lưu</h2>
        </div>
        <strong className={checks.every(check => check.ok) ? 'ready' : 'needs-review'}>
          {checks.every(check => check.ok) ? 'Kế hoạch cân đối' : 'Cần xem lại'}
        </strong>
      </div>
      <div className="lp-readiness-list">
        {checks.map(check => (
          <div key={check.label} className={check.ok ? 'is-ready' : 'needs-review'}>
            <span aria-hidden="true">{check.ok ? '✓' : '!'}</span>
            <p>{check.label}</p>
            {check.edit && (
              <button type="button" onClick={check.edit}>
                Chỉnh sửa →
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
