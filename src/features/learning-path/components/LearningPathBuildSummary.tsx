import { ThunderboltOutlined } from '@ant-design/icons'
import type { Draft } from '../types/learningPath.types'
import { allTasks, missingQuestions, sumMissing, tasksOfWeek } from '../utils/planMetrics'

interface Props {
  draft: Draft
  week: number
  selectedIds: number[]
  onSelect: (ids: number[]) => void
  onGenerate: () => void
}

/** Bulk "fill missing questions" bar of the weekly plan; hidden once every task has enough questions. */
export function LearningPathBuildSummary({ draft, week, selectedIds, onSelect, onGenerate }: Props) {
  const missingAll = allTasks(draft).filter(task => missingQuestions(task) > 0)
  const allIds = missingAll.map(task => task.id)
  const weekIds = tasksOfWeek(draft, week)
    .filter(task => missingQuestions(task) > 0)
    .map(task => task.id)
  const allChecked = allIds.length > 0 && allIds.every(id => selectedIds.includes(id))
  const weekChecked =
    weekIds.length > 0 && selectedIds.length === weekIds.length && weekIds.every(id => selectedIds.includes(id))
  const missingTotal = sumMissing(missingAll)
  if (missingTotal === 0) return null

  return (
    <div className="lp-bp-bulk">
      <label className="lp-bp-check">
        <input type="checkbox" checked={allChecked} onChange={() => onSelect(allChecked ? [] : allIds)} />
        Chọn toàn lộ trình ({allIds.length})
      </label>
      <button
        type="button"
        className="lp-bp-btn"
        aria-pressed={weekChecked}
        disabled={weekIds.length === 0}
        onClick={() => onSelect(weekChecked ? [] : weekIds)}
      >
        Chỉ tuần này ({weekIds.length})
      </button>
      <button type="button" className="lp-bp-btn is-ai" onClick={onGenerate}>
        <ThunderboltOutlined aria-hidden="true" />
        AI tạo câu còn thiếu ({missingTotal} câu)
      </button>
    </div>
  )
}
