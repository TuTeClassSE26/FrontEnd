import { useEffect, useMemo, useRef, useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import { sortIssues, summarizeWeeks, type PlanIssue, type WeekSummary } from '../utils/planIssues'
import { MapStage } from './LearningPathMapStage'
import { TreasureOverlay, TreasurePanel } from './LearningPathMapTreasure'
import type { Draft, Question, Reward } from '../types/learningPath.types'
import { MapQuestionPanel } from './LearningPathMapQuestion'
import { MAX_NODES, MapRoute, nodesFor } from './LearningPathMapRoute'
import { requiredQuestions } from '../utils/planMetrics'
import {
  Icon,
  OverviewPanel,
  noun,
  taskLabel,
  TaskPanel,
  WeekPanel,
  type Entry,
  type MapActions,
  type MapCtx,
  type MapFocus,
} from './LearningPathMapParts'


type Props = MapActions & {
  draft: Draft
  /** Restores the plan as it was before a fix ("Hoàn tác"). */
  onRestore: (draft: Draft) => void
  /** Goes on to step 4, Duyệt & giao. */
  onContinue: () => void
  /** Replaces the plan's rewards (treasure panel). */
  onRewards: (rewards: Reward[]) => void
  /** Writes one question back into the plan (a new one when the index is past the end); null removes it. */
  saveQuestion: (taskId: number, index: number, question: Question | null) => void
  onNotice: (text: string) => void
}

export function LearningPathMapView(props: Props) {
  const { draft, onRestore, onContinue, onRewards, saveQuestion, onNotice, ...baseActions } = props
  const [focus, setFocus] = useState<MapFocus>({})
  /** The question being edited in the side panel, if any; an index past the last question is a new one. */
  const [editing, setEditing] = useState<{ lessonId: number; taskId: number; index: number } | null>(null)
  const actions: MapActions = { ...baseActions, editQuestion: (lessonId, taskId, index) => setEditing({ lessonId, taskId, index }) }
  const [cursor, setCursor] = useState<number | null>(null)
  const [skipped, setSkipped] = useState<string[]>([])
  const history = useRef<Record<string, Draft>>({})
  const skippedSet = useMemo(() => new Set(skipped), [skipped])
  const everything = useMemo(() => summarizeWeeks(draft), [draft])
  const weeks = useMemo(() => summarizeWeeks(draft, skippedSet), [draft, skippedSet])
  const allIssues = useMemo(() => everything.flatMap(item => item.issues), [everything])
  /** Every issue seen so far, in a stable order, so a fixed one stays in the list as "done". */
  const [baseline, setBaseline] = useState<PlanIssue[]>(() => sortIssues(allIssues))

  useEffect(() => {
    setBaseline(current => {
      const known = new Set(current.map(item => item.id))
      const added = sortIssues(allIssues.filter(item => !known.has(item.id)))
      return added.length ? [...current, ...added] : current
    })
  }, [allIssues])

  const liveIds = useMemo(() => new Set(weeks.flatMap(item => item.issues.map(issue => issue.id))), [weeks])
  const entries: Entry[] = useMemo(
    () => baseline.map(issue => ({ issue, state: skippedSet.has(issue.id) ? 'skipped' : liveIds.has(issue.id) ? 'open' : 'done' })),
    [baseline, skippedSet, liveIds],
  )
  const mustOpen = entries.filter(entry => entry.state === 'open' && entry.issue.severity === 'must').length
  const shouldOpen = entries.filter(entry => entry.state === 'open' && entry.issue.severity === 'should').length
  const week = weeks.find(item => item.week === focus.week)
  const slot = week?.slots.find(item => item.lesson.id === focus.lessonId && item.sessionIndex === focus.sessionIndex)
  const task = slot?.tasks.find(item => item.id === focus.taskId)
  const editQuestion = task && editing && editing.taskId === task.id ? (task.questions?.[editing.index] ?? blankQuestion(task.id, editing.index)) : undefined

  const ctx: MapCtx = {
    draft,
    weeks,
    entries,
    cursor,
    mustOpen,
    shouldOpen,
    focus,
    actions,
    act: (issue, run) => {
      history.current[issue.id] = draft
      run()
    },
    canUndo: id => !!history.current[id],
    undo: id => {
      const before = history.current[id]
      if (before) onRestore(before)
      delete history.current[id]
    },
    skip: id => setSkipped(current => (current.includes(id) ? current : [...current, id])),
    unskip: id => setSkipped(current => current.filter(item => item !== id)),
    goTo: next => {
      setEditing(null)
      setFocus(next)
      if (!next.week) {
        setCursor(null)
        return
      }
      // Opening a week puts the "Việc i/n" stepper on its first open issue, like going there from the list.
      const first = entries.findIndex(entry => entry.state === 'open' && entry.issue.week === next.week)
      setCursor(current => (current !== null && entries[current]?.issue.week === next.week ? current : first >= 0 ? first : null))
    },
    jump: index => {
      const entry = entries[index]
      if (!entry) return
      const issue = entry.issue
      setEditing(null)
      setCursor(index)
      // Only a task has a screen of its own; week- and session-level issues are fixed on the week screen.
      setFocus({
        week: issue.week,
        lessonId: issue.taskId ? issue.lessonId : undefined,
        sessionIndex: issue.taskId ? issue.sessionIndex : undefined,
        taskId: issue.taskId,
      })
    },
    onContinue,
  }

  return (
    <div className="lpm">
      <section
        className="lpm-map"
        aria-label="Bản đồ lộ trình"
        onClick={event => {
          // Clicking empty map (not a week, pill or the chest) goes back to the overview.
          if ((event.target as Element).closest('button, select, label')) return
          ctx.goTo({})
        }}
      >
        <img src={GAMIFICATION_ASSETS.islandMap} alt="" className="lpm-map-img" draggable={false} />
        <MapRoute weeks={weeks} nodes={nodesFor(weeks.length).slice(0, Math.min(weeks.length, MAX_NODES))} />
        <div
          className={`lpm-progress ${mustOpen === 0 ? 'is-ready' : ''}`}
          role="status"
          aria-label={mustOpen === 0 ? 'Sẵn sàng giao bài' : 'Chưa thể giao bài'}
          title={mustOpen === 0 ? 'Sẵn sàng giao bài' : 'Chưa thể giao bài'}
        >
          <Icon name={mustOpen === 0 ? 'check' : 'lock'} />
          <span className="lpm-progress-bar" aria-hidden="true">
            <i style={{ width: `${entries.length ? (entries.filter(entry => entry.state !== 'open').length / entries.length) * 100 : 100}%` }} />
          </span>
          <b>
            {entries.filter(entry => entry.state !== 'open').length}/{entries.length}
          </b>
        </div>

        {weeks.slice(0, MAX_NODES).map(item => (
          <WeekNode
            key={item.week}
            item={item}
            pos={nodesFor(weeks.length)[item.week - 1]}
            focus={focus}
            dim={(!!focus.week && focus.week !== item.week) || !!focus.treasure}
            noun={noun(entries)}
            settled={settledKind(entries, item)}
            pill={contextPill(focus, item)}
            onClick={() => ctx.goTo({ week: item.week })}
          />
        ))}
        <TreasureOverlay draft={draft} active={!!focus.treasure} onOpen={() => ctx.goTo({ treasure: true })} />
        {weeks.length > MAX_NODES && !focus.week && !focus.treasure && (
          <div className="lpm-extra" aria-label="Các tuần còn lại">
            {weeks.slice(MAX_NODES).map(item => (
              <button key={item.week} type="button" className={`lpm-node-chip lpm-node-chip--${item.status}`} onClick={() => ctx.goTo({ week: item.week })}>
                Tuần {item.week}
                {item.issues.length > 0 && ` · ${item.issues.length} việc`}
              </button>
            ))}
          </div>
        )}
      </section>

      <aside className="lpm-panel" aria-live="polite">
        {focus.treasure && (
          <TreasurePanel draft={draft} onBack={() => ctx.goTo({})} onRewards={onRewards} />
        )}
        {!focus.treasure && !week && <OverviewPanel ctx={ctx} />}
        {week && !(slot && task) && <WeekPanel ctx={ctx} week={week} />}
        {week && slot && task && editQuestion && editing && (
          <MapQuestionPanel
            key={task.id}
            task={task}
            question={editQuestion}
            index={editing.index}
            total={requiredQuestions(task)}
            crumbs={[
              { label: 'Lộ trình', onClick: () => ctx.goTo({}) },
              { label: `Tuần ${week.week}`, onClick: () => ctx.goTo({ week: week.week }) },
              { label: taskLabel(week, task), onClick: () => setEditing(null) },
            ]}
            onClose={() => setEditing(null)}
            onSave={next => {
              saveQuestion(task.id, editing.index, next)
              onNotice('Đã lưu câu hỏi.')
              // Carry on with the next question (a blank one while the task is short); when it is full, close.
              setEditing(editing.index + 1 < requiredQuestions(task) ? { ...editing, index: editing.index + 1 } : null)
            }}
            onDelete={() => {
              saveQuestion(task.id, editing.index, null)
              onNotice('Đã xóa câu hỏi. Bạn có thể nhờ AI tạo câu thay thế.')
              setEditing(null)
            }}
          />
        )}
        {week && slot && task && !(editQuestion && editing) && <TaskPanel ctx={ctx} week={week} slot={slot} task={task} />}
      </aside>
    </div>
  )
}

/** The name of the focused task, shown next to the focused week. */
function contextPill(focus: MapFocus, item: WeekSummary) {
  if (focus.week !== item.week || !focus.taskId) return ''
  const task = item.tasks.find(entry => entry.id === focus.taskId)
  return task ? taskLabel(item, task) : ''
}


/** Text of the state chip of a week: what is left to do there. */
/** Whether everything that was wrong in a week has been fixed, and if so whether it was only missing questions. */
function settledKind(entries: Entry[], item: WeekSummary): false | 'questions' | 'other' {
  const done = entries.filter(entry => entry.issue.week === item.week && entry.state === 'done')
  if (done.length === 0 || item.issues.length > 0) return false
  return done.every(entry => entry.issue.fix === 'fill-questions') ? 'questions' : 'other'
}

function weekStatus(item: WeekSummary, noun: string, settled: false | 'questions' | 'other') {
  const open = item.issues.length
  return open > 0
    ? `${open} ${noun} cần sửa`
    : settled
      ? settled === 'questions'
        ? 'Đã đủ câu hỏi'
        : 'Đã gỡ cảnh báo'
      : item.skipped > 0
        ? `Đã bỏ qua ${item.skipped}`
        : item.slots.length === 0
          ? 'Chưa có buổi'
          : 'Ổn'
}

/** One week on the island: the same round badge + card as the student's map (`MapStage`), with the state of the week. */
function WeekNode({
  item,
  pos,
  focus,
  dim,
  settled,
  noun,
  pill,
  onClick,
}: {
  item: WeekSummary
  pos: { left: number; top: number }
  focus: MapFocus
  dim: boolean
  settled: false | 'questions' | 'other'
  noun: string
  pill: string
  onClick: () => void
}) {
  const focused = focus.week === item.week
  const tone = item.status === 'must' ? 'must' : item.status === 'should' ? 'should' : item.status === 'empty' ? 'idle' : 'ok'
  const status = weekStatus(item, noun, settled)
  return (
    <MapStage
      pos={pos}
      tone={tone}
      icon={tone === 'ok' ? 'check' : tone === 'idle' ? 'plus' : 'alert'}
      number={item.week}
      label={`Tuần ${item.week}`}
      title={item.title || 'Chưa tạo tuần'}
      meta={status}
      selected={focused}
      dim={dim}
      ariaLabel={`Tuần ${item.week}. ${status}`}
      onClick={onClick}
    >
      {focused && pill && <span className="lpm-stage__ctx">{pill}</span>}
    </MapStage>
  )
}

/** An empty question to compose; it only enters the plan when the teacher saves it. */
function blankQuestion(taskId: number, position: number): Question {
  // A stable id, so the editor keeps what is typed while the panel re-renders.
  return { id: 9_000_000 + taskId * 100 + position, text: '', options: ['', '', '', ''], answer: 0, kind: 'single', level: 'Thông hiểu', minutes: 1, explanation: '', source: 'Giáo viên' }
}
