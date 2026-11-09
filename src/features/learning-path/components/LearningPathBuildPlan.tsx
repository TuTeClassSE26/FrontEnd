import { useState } from 'react'
import {
  CheckCircleFilled,
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  FormOutlined,
  PlusOutlined,
  UnorderedListOutlined,
  UpOutlined,
  WarningFilled,
} from '@ant-design/icons'
import type { Draft, Lesson, Task } from '../types/learningPath.types'
import {
  haveQuestions,
  missingQuestions,
  requiredQuestions,
  sessionSlots,
  taskMinutes,
  weekdayName,
  tasksOfWeek,
  type SessionSlot,
} from '../utils/planMetrics'
import { LearningPathTaskQuestions } from './LearningPathTaskQuestions'
import { LearningPathScheduleNote } from './LearningPathScheduleNote'

interface Props {
  draft: Draft
  week: number
  selectedIds: number[]
  expandedId: number | null
  onWeek: (week: number) => void
  onAddWeek: () => void
  onDeleteWeek: (week: number) => void
  onAddSession: (week: number) => void
  onAddTask: (lessonId: number, sessionIndex: number) => void
  onEditSession: (lessonId: number, sessionIndex: number) => void
  onDeleteSession: (lessonId: number, sessionIndex: number) => void
  onEditTask: (lessonId: number, taskId: number) => void
  onDeleteTask: (lessonId: number, taskId: number) => void
  onSelect: (ids: number[]) => void
  onExpand: (taskId: number | null) => void
  onGenerate: (taskIds: number[]) => void
  onEditQuestion: (lessonId: number, taskId: number, index: number) => void
  onOverview: () => void
  onOpenProfile?: () => void
}

const toneOf = (difficulty: string) => (difficulty === 'Cơ bản' ? 'basic' : difficulty === 'Nâng cao' ? 'advanced' : 'applied')

export function LearningPathBuildPlan({
  draft,
  week,
  selectedIds,
  expandedId,
  onWeek,
  onAddWeek,
  onDeleteWeek,
  onAddSession,
  onAddTask,
  onEditSession,
  onDeleteSession,
  onEditTask,
  onDeleteTask,
  onSelect,
  onExpand,
  onGenerate,
  onEditQuestion,
  onOverview,
  onOpenProfile,
}: Props) {
  const [collapsed, setCollapsed] = useState<string[]>([])
  const lessons = draft.lessons.filter(item => item.selected && item.week === week)
  const slots = sessionSlots(draft, week)
  const planned = draft.weekdays.length
  const days = draft.weekdays.map(weekdayName).join(', ')
  const toggle = (key: string) =>
    setCollapsed(current => (current.includes(key) ? current.filter(item => item !== key) : [...current, key]))
  const toggleSelect = (id: number) =>
    onSelect(selectedIds.includes(id) ? selectedIds.filter(item => item !== id) : [...selectedIds, id])

  return (
    <div className="lp-bp-layout">
      <aside className="lp-bp-weeks" aria-label="Các tuần trong lộ trình">
        <LearningPathScheduleNote draft={draft} onJumpToOverload={onWeek} onOpenProfile={onOpenProfile} />
        <div className="lp-bp-weeks-head">
          <strong>Lộ trình</strong>
        </div>
        <ul>
          {Array.from({ length: draft.weeks }, (_, index) => index + 1).map(number => {
            const items = tasksOfWeek(draft, number)
            const sessions = draft.lessons
              .filter(item => item.selected && item.week === number)
              .reduce((sum, item) => sum + item.sessions, 0)
            const minutes = items.reduce((sum, task) => sum + taskMinutes(task), 0)
            return (
              <li key={number}>
                <button
                  type="button"
                  className={`lp-bp-week-item ${week === number ? 'is-active' : ''}`}
                  aria-current={week === number ? 'step' : undefined}
                  onClick={() => onWeek(number)}
                >
                  <b>
                    Tuần {number}
                    {sessions > 0 && sessions !== planned && (
                      <WarningFilled className="lp-bp-week-flag" aria-label="Số buổi khác thiết lập" />
                    )}
                  </b>
                  <small>
                    {sessions} buổi · {items.length} nhiệm vụ · {minutes} phút
                  </small>
                </button>
                <button
                  type="button"
                  className="lp-bp-icon is-danger"
                  aria-label={`Xóa tuần ${number}`}
                  disabled={draft.weeks <= 1}
                  title={draft.weeks <= 1 ? 'Lộ trình cần ít nhất một tuần' : undefined}
                  onClick={() => onDeleteWeek(number)}
                >
                  <DeleteOutlined aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
        <button type="button" className="lp-bp-add-week" onClick={onAddWeek}>
          <PlusOutlined aria-hidden="true" /> Thêm tuần
        </button>
      </aside>

      <section className="lp-bp-week" aria-label={`Kế hoạch tuần ${week}`}>
        <header className="lp-bp-week-head">
          {/* <div>
            <h2>
              Tuần {week} · {weekRangeLabel(draft.start, week)}
            </h2>
          </div> */}
          {lessons.length > 0 && (
            <button type="button" className="lp-bp-btn" onClick={() => onAddSession(week)}>
              <PlusOutlined aria-hidden="true" /> Thêm buổi
            </button>
          )}
        </header>

        {slots.length > 0 && slots.length !== planned && (
          <p className="lp-bp-week-warn" role="status">
            <WarningFilled aria-hidden="true" />
            {slots.length > planned
              ? `Tuần này có ${slots.length} buổi, nhiều hơn ${planned} thứ đã chọn ở bước 2 (${days}). Buổi thừa chưa có thứ.`
              : `Tuần này có ${slots.length} buổi, ít hơn ${planned} thứ đã chọn ở bước 2 (${days}).`}
          </p>
        )}

        {lessons.length === 0 && (
          <div className="lp-bp-empty">
            <strong>Tuần này chưa có bài học.</strong>
            <p>Chọn nội dung ở phần Tổng nội dung & phân bổ, sau đó chuyển bài vào tuần này.</p>
            <button type="button" className="lp-bp-btn" onClick={onOverview}>
              Chọn bài học →
            </button>
          </div>
        )}

        <div className="lp-bp-sessions">
          {slots.map(slot => (
            <SessionCard
              key={slot.key}
              slot={slot}
              lesson={slot.lesson}
              open={!collapsed.includes(slot.key)}
              canDelete={slots.length > 1}
              selectedIds={selectedIds}
              expandedId={expandedId}
              onToggle={() => toggle(slot.key)}
              onEditSession={() => onEditSession(slot.lesson.id, slot.sessionIndex)}
              onDeleteSession={() => onDeleteSession(slot.lesson.id, slot.sessionIndex)}
              onAddTask={() => onAddTask(slot.lesson.id, slot.sessionIndex)}
              onEditTask={taskId => onEditTask(slot.lesson.id, taskId)}
              onDeleteTask={taskId => onDeleteTask(slot.lesson.id, taskId)}
              onToggleSelect={toggleSelect}
              onExpand={onExpand}
              onGenerate={onGenerate}
              onEditQuestion={(taskId, index) => onEditQuestion(slot.lesson.id, taskId, index)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

interface SessionProps {
  slot: SessionSlot
  lesson: Lesson
  open: boolean
  canDelete: boolean
  selectedIds: number[]
  expandedId: number | null
  onToggle: () => void
  onEditSession: () => void
  onDeleteSession: () => void
  onAddTask: () => void
  onEditTask: (taskId: number) => void
  onDeleteTask: (taskId: number) => void
  onToggleSelect: (taskId: number) => void
  onExpand: (taskId: number | null) => void
  onGenerate: (taskIds: number[]) => void
  onEditQuestion: (taskId: number, index: number) => void
}

function SessionCard({
  slot,
  open,
  canDelete,
  selectedIds,
  expandedId,
  onToggle,
  onEditSession,
  onDeleteSession,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleSelect,
  onExpand,
  onGenerate,
  onEditQuestion,
}: SessionProps) {
  const over = slot.minutes > slot.capacity
  return (
    <section className={`lp-bp-session ${over ? 'is-over' : ''}`}>
      <div className="lp-bp-session-head">
        <button type="button" className="lp-bp-session-toggle" aria-expanded={open} onClick={onToggle}>
          <span className="lp-bp-session-no">{slot.number}</span>
          <span className="lp-bp-session-title">
            <strong>
              Buổi {slot.number} · {slot.dayLabel}
            </strong>
            <small>
              {slot.title} · {slot.tasks.length} nhiệm vụ
            </small>
          </span>
        </button>
        <div className="lp-bp-load" title={over ? `Vượt ${slot.minutes - slot.capacity} phút so với thời lượng buổi` : undefined}>
          <span className="lp-bp-load-bar" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (slot.minutes / Math.max(1, slot.capacity)) * 100)}%` }} />
          </span>
          <b>
            {slot.minutes}/{slot.capacity} phút
          </b>
          {over && <WarningFilled aria-label="Vượt thời lượng" />}
        </div>
        <button type="button" className="lp-bp-icon" aria-label={`Sửa buổi ${slot.number}`} onClick={onEditSession}>
          <EditOutlined aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lp-bp-icon is-danger"
          aria-label={`Xóa buổi ${slot.number}`}
          disabled={!canDelete}
          title={canDelete ? undefined : 'Mỗi tuần cần ít nhất một buổi'}
          onClick={onDeleteSession}
        >
          <DeleteOutlined aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lp-bp-icon"
          aria-label={open ? `Thu gọn buổi ${slot.number}` : `Mở buổi ${slot.number}`}
          aria-expanded={open}
          onClick={onToggle}
        >
          {open ? <UpOutlined aria-hidden="true" /> : <DownOutlined aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <div className="lp-bp-tasks">
          {slot.tasks.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              lesson={slot.lesson}
              selected={selectedIds.includes(task.id)}
              expanded={expandedId === task.id}
              onSelect={() => onToggleSelect(task.id)}
              onEdit={() => onEditTask(task.id)}
              onDelete={() => onDeleteTask(task.id)}
              onExpand={() => onExpand(expandedId === task.id ? null : task.id)}
              onGenerate={() => onGenerate([task.id])}
              onEditQuestion={index => onEditQuestion(task.id, index)}
            />
          ))}
          {slot.tasks.length === 0 && <p className="lp-bp-empty-line">Chưa có nhiệm vụ cho buổi này.</p>}
          <button type="button" className="lp-bp-add-task" onClick={onAddTask}>
            <PlusOutlined aria-hidden="true" /> Thêm nhiệm vụ
          </button>
        </div>
      )}
    </section>
  )
}

interface TaskRowProps {
  task: Task
  lesson: Lesson
  selected: boolean
  expanded: boolean
  onSelect: () => void
  onEdit: () => void
  onDelete: () => void
  onExpand: () => void
  onGenerate: () => void
  onEditQuestion: (index: number) => void
}

function TaskRow({ task, selected, expanded, onSelect, onEdit, onDelete, onExpand, onGenerate, onEditQuestion }: TaskRowProps) {
  const missing = missingQuestions(task)
  const required = requiredQuestions(task)
  const essay = task.method === 'Tự luận'
  return (
    <div className={`lp-bp-task ${expanded ? 'is-open' : ''}`}>
      <div className="lp-bp-task-row">
        <span className="lp-bp-task-select">
          {missing > 0 && (
            <input
              type="checkbox"
              aria-label={`Chọn ${task.title} để tạo câu còn thiếu`}
              checked={selected}
              onChange={onSelect}
            />
          )}
        </span>
        <span className="lp-bp-task-icon" aria-hidden="true">
          {essay ? <FormOutlined /> : <UnorderedListOutlined />}
        </span>
        <button
          type="button"
          className="lp-bp-task-main"
          aria-expanded={expanded}
          aria-label={`${expanded ? 'Ẩn' : 'Xem'} câu hỏi của ${task.title}`}
          onClick={onExpand}
        >
          <strong>
            {task.title}
            {task.edited && <em className="lp-bp-edited">Đã chỉnh</em>}
          </strong>
          <small>
            {task.method} · {required} câu · {taskMinutes(task)} phút ·{' '}
            <span className={`lp-bp-level is-${toneOf(task.difficulty)}`}>{task.difficulty}</span>
          </small>
        </button>
        <span className={`lp-bp-count ${missing > 0 ? 'is-warn' : 'is-ok'}`}>
          {missing > 0 ? (
            `${haveQuestions(task)}/${required} · thiếu ${missing}`
          ) : (
            <>
              <CheckCircleFilled aria-hidden="true" /> {haveQuestions(task)}/{required}
            </>
          )}
        </span>
        <button type="button" className="lp-bp-icon" aria-label={`Sửa ${task.title}`} onClick={onEdit}>
          <EditOutlined aria-hidden="true" />
        </button>
        <button type="button" className="lp-bp-icon is-danger" aria-label={`Xóa ${task.title}`} onClick={onDelete}>
          <DeleteOutlined aria-hidden="true" />
        </button>
      </div>
      {expanded && <LearningPathTaskQuestions task={task} onGenerate={onGenerate} onEdit={onEditQuestion} />}
    </div>
  )
}
