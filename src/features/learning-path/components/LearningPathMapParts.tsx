import { useState } from 'react'
import type { PlanIssue, WeekSummary } from '../utils/planIssues'
import { haveQuestions, requiredQuestions, taskMinutes, weekSpanLabel, type SessionSlot } from '../utils/planMetrics'
import type { Draft, Question, Task } from '../types/learningPath.types'

/** Where the teacher is in the week → task tree; empty = whole path. The lesson/session ids only locate the task. */
export type MapFocus = { treasure?: boolean; week?: number; lessonId?: number; sessionIndex?: number; taskId?: number }
export type EntryState = 'open' | 'done' | 'skipped'
export type Entry = { issue: PlanIssue; state: EntryState }

export type MapActions = {
  addSession: (week: number) => void
  addTask: (lessonId: number, sessionIndex: number, topic?: string) => void
  editSession: (lessonId: number, sessionIndex: number) => void
  editTask: (lessonId: number, taskId: number) => void
  editQuestion: (lessonId: number, taskId: number, index: number) => void
  fill: (taskIds: number[]) => void
  move: (taskId: number, lessonId: number, sessionIndex: number) => void
}

/** Everything the panels need from the map view. */
export type MapCtx = {
  draft: Draft
  weeks: WeekSummary[]
  entries: Entry[]
  cursor: number | null
  mustOpen: number
  shouldOpen: number
  focus: MapFocus
  actions: MapActions
  /** Runs a fix and remembers the plan before it, so the teacher can undo it. */
  act: (issue: PlanIssue, run: () => void) => void
  canUndo: (issueId: string) => boolean
  undo: (issueId: string) => void
  skip: (issueId: string) => void
  unskip: (issueId: string) => void
  goTo: (focus: MapFocus) => void
  jump: (index: number) => void
  onContinue: () => void
}

/* ---------- small pieces ---------- */

export function Icon({ name }: { name: 'lock' | 'eye' | 'check' }) {
  const common = { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const
  if (name === 'lock')
    return (
      <svg {...common}>
        <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
      </svg>
    )
  if (name === 'eye')
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    )
  return (
    <svg {...common} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

type Crumb = { label: string; onClick?: () => void }
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="lpm-crumbs" aria-label="Vị trí">
      {items.map((item, index) => (
        <span key={`${index}-${item.label}`}>
          {index > 0 && <i aria-hidden="true">›</i>}
          {item.onClick ? (
            <button type="button" onClick={item.onClick}>
              {item.label}
            </button>
          ) : (
            <b>{item.label}</b>
          )}
        </span>
      ))}
    </nav>
  )
}

const entryTitle = (issue: PlanIssue) => `Tuần ${issue.week} · ${issue.label}`

/** "Đồ thị · Luyện cơ bản (buổi 2)" → "Đồ thị · Luyện cơ bản": a task is named after its topic and type only. */
export const taskName = (title: string) => title.replace(/\s*\(buổi \d+\)\s*$/i, '')
/** Topic on top, type ("Luyện cơ bản", "Vận dụng") underneath; a title without a type has no second line. */
const splitName = (title: string) => {
  const [topic, ...rest] = taskName(title).split(' · ')
  return { topic, type: rest.join(' · ') }
}
/** Just the name of the task, without its type ("Đồ thị · Luyện cơ bản" → "Đồ thị"). */
export const topicName = (title: string) => splitName(title).topic
/** Name shown for a task: its topic, numbered (Đồ thị 1, Đồ thị 2…) when the week has several tasks on the same topic. */
export function taskLabel(week: WeekSummary | undefined, task: Task) {
  const topic = topicName(task.title)
  const same = week?.tasks.filter(item => topicName(item.title) === topic) ?? []
  return same.length > 1 ? `${topic} ${same.findIndex(item => item.id === task.id) + 1}` : topic
}
/** Same, for a row of the issue list: a task issue gets its task's label, any other issue its own short name. */
export function issueLabel(weeks: WeekSummary[], issue: PlanIssue) {
  const week = weeks.find(item => item.week === issue.week)
  const task = issue.taskId === undefined ? undefined : week?.tasks.find(item => item.id === issue.taskId)
  return task ? taskLabel(week, task) : issue.name ? topicName(issue.name) : issue.label
}
const taskSources = (task: Task) =>
  [...new Set((task.questions ?? []).map(question => question.source))].join(' + ') || task.source || task.method

const nextOpen = (entries: Entry[], from: number | null) => {
  for (let step = 1; step <= entries.length; step += 1) {
    const index = ((from ?? -1) + step) % entries.length
    if (entries[index]?.state === 'open') return index
  }
  return -1
}

/* ---------- fixes ---------- */

type Fix = { label: string; primary?: boolean; recommended?: boolean; run: () => void }

const freeMinutes = (slot: SessionSlot) => slot.capacity - slot.minutes

function fixesFor(issue: PlanIssue, week: WeekSummary, { actions }: MapCtx): Fix[] {
  const slot = week.slots.find(item => item.lesson.id === issue.lessonId && item.sessionIndex === issue.sessionIndex)
  const first = week.slots[0]
  const addSession: Fix = { label: 'Thêm buổi mới', run: () => actions.addSession(week.week) }
  switch (issue.fix) {
    case 'add-session':
      return [{ ...addSession, primary: true, recommended: true }]
    case 'add-task': {
      if (issue.topic) {
        const best = [...week.slots].sort((a, b) => freeMinutes(b) - freeMinutes(a))[0]
        return best
          ? [
              {
                label: `Gán vào Buổi ${best.number}`,
                primary: true,
                recommended: true,
                run: () => actions.addTask(best.lesson.id, best.sessionIndex, issue.topic),
              },
              addSession,
            ]
          : [{ ...addSession, primary: true }]
      }
      return slot ? [{ label: 'Thêm nhiệm vụ', primary: true, recommended: true, run: () => actions.addTask(slot.lesson.id, slot.sessionIndex) }] : []
    }
    case 'edit-session': {
      const target = slot ?? first
      return target
        ? [{ label: 'Chỉnh buổi học', primary: true, recommended: true, run: () => actions.editSession(target.lesson.id, target.sessionIndex) }]
        : []
    }
    case 'fill-questions': {
      const lessonId = issue.lessonId ?? 0
      const taskId = issue.taskId ?? 0
      return [
        { label: `AI tạo ${issue.missing} câu còn thiếu`, primary: true, recommended: true, run: () => actions.fill([taskId]) },
        { label: 'Chọn thêm từ kho đề', run: () => actions.editTask(lessonId, taskId) },
        { label: 'Tự soạn câu hỏi', run: () => actions.editTask(lessonId, taskId) },
      ]
    }
    case 'over-time': {
      if (!slot) return []
      const last = slot.tasks.at(-1)
      if (!last) return []
      const target = week.slots
        .filter(item => item.key !== slot.key && freeMinutes(item) >= taskMinutes(last))
        .sort((a, b) => freeMinutes(b) - freeMinutes(a))[0]
      const fixes: Fix[] = target
        ? [
            {
              label: `Chuyển “${last.title}” sang Buổi ${target.number}`,
              primary: true,
              recommended: true,
              run: () => actions.move(last.id, target.lesson.id, target.sessionIndex),
            },
          ]
        : [{ ...addSession, primary: true }]
      fixes.push({ label: 'Rút gọn một nhiệm vụ', run: () => actions.editTask(slot.lesson.id, last.id) })
      return fixes
    }
  }
}

/* ---------- issue / resolved cards ---------- */

function IssueCard({ entry, week, ctx }: { entry: Entry; week: WeekSummary; ctx: MapCtx }) {
  const { issue } = entry
  const fixes = fixesFor(issue, week, ctx)
  const must = issue.severity === 'must'
  return (
    <article className={`lpm-issue lpm-issue--${issue.severity}`}>
      <span className="lpm-badge">
        <Icon name={must ? 'lock' : 'eye'} />
        {must ? 'PHẢI SỬA · chặn giao bài' : 'NÊN XEM · không chặn giao bài'}
      </span>
      <h4>{issue.title}</h4>
      <dl>
        <dt>Vấn đề</dt>
        <dd>{issue.problem}</dd>
        <dt>Căn cứ</dt>
        <dd>{issue.basis}</dd>
        <dt>Cách sửa</dt>
        <dd className="lpm-fixes">
          {fixes.map(fix => (
            <button
              key={fix.label}
              type="button"
              className={`lpm-btn ${fix.primary ? 'lpm-btn--primary' : ''}`}
              onClick={() => ctx.act(issue, fix.run)}
            >
              <span>{fix.label}</span>
              {fix.recommended && <em>Khuyến nghị</em>}
            </button>
          ))}
          {!must && (
            <button type="button" className="lpm-skip" onClick={() => ctx.skip(issue.id)}>
              <Icon name="eye" /> Giữ nguyên, không nhắc lại
            </button>
          )}
        </dd>
      </dl>
    </article>
  )
}

function ResolvedCard({ entry, index, total, ctx }: { entry: Entry; index: number; total: number; ctx: MapCtx }) {
  const { issue } = entry
  const skipped = entry.state === 'skipped'
  const can = skipped || ctx.canUndo(issue.id)
  return (
    <article className={`lpm-resolved ${skipped ? 'is-skipped' : ''}`}>
      <span className="lpm-resolved-mark">{skipped ? <Icon name="eye" /> : <Icon name="check" />}</span>
      <div>
        <header>
          <strong>
            {skipped ? 'Đã bỏ qua' : 'Đã xong'} · việc {index + 1}/{total}
          </strong>
          {can && (
            <button type="button" onClick={() => (skipped ? ctx.unskip(issue.id) : ctx.undo(issue.id))}>
              {skipped ? 'Xem lại' : 'Hoàn tác'}
            </button>
          )}
        </header>
        <p>
          {skipped
            ? `${issue.title}. Học sinh vẫn nhận bài như bình thường.`
            : `${issue.title} đã được xử lý, không còn cảnh báo ở tầng ${issue.level}.`}
        </p>
        {!skipped && (
          <small>
            Cảnh báo “{issue.severity === 'must' ? 'Phải sửa' : 'Nên xem'}” ở Tuần {issue.week} đã được gỡ.
          </small>
        )}
      </div>
    </article>
  )
}

function IssueList({ entries, week, ctx }: { entries: Entry[]; week: WeekSummary; ctx: MapCtx }) {
  return (
    <>
      {entries.map(entry =>
        entry.state === 'open' ? (
          <IssueCard key={entry.issue.id} entry={entry} week={week} ctx={ctx} />
        ) : (
          <ResolvedCard key={entry.issue.id} entry={entry} index={ctx.entries.indexOf(entry)} total={ctx.entries.length} ctx={ctx} />
        ),
      )}
    </>
  )
}

type FooterAction = { label: string; run: () => void }

export function Footer({
  hint,
  back,
  main,
  aside,
}: {
  hint: string
  back?: FooterAction
  main: FooterAction & { tone?: 'must' | 'ok'; bolt?: boolean; disabled?: boolean }
  /** Small link on the right of the hint line, e.g. "Về map". */
  aside?: FooterAction & { danger?: boolean }
}) {
  return (
    <footer className="lpm-foot">
      <div className="lpm-foot-row">
        {back && (
          <button type="button" className="lpm-cta lpm-cta--ghost" onClick={back.run}>
            ‹ {back.label}
          </button>
        )}
        <button type="button" className={`lpm-cta ${main.tone ? `lpm-cta--${main.tone}` : ''}`} onClick={main.run} disabled={main.disabled}>
          {main.bolt && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
            </svg>
          )}
          {main.label}
          {!main.bolt && ' ›'}
        </button>
      </div>
      {(hint || aside) && (
        <div className="lpm-foot-note">
          {hint && <p>{hint}</p>}
          {aside && (
            <button type="button" className={aside.danger ? 'is-danger' : undefined} onClick={aside.run}>
              {aside.label}
            </button>
          )}
        </div>
      )}
    </footer>
  )
}

/* ---------- overview ---------- */

/** "nhiệm vụ" when every item is a task, else the more general "việc". */
export const noun = (entries: Entry[]) => (entries.length > 0 && entries.every(entry => entry.issue.taskId) ? 'nhiệm vụ' : 'việc')

/** Right-hand text of a row: what is wrong, short. */
const rowTag = (issue: PlanIssue) => (issue.missing ? `Thiếu ${issue.missing} câu` : issue.severity === 'must' ? 'Phải sửa' : 'Nên xem')

export function OverviewPanel({ ctx }: { ctx: MapCtx }) {
  const { weeks, entries, mustOpen } = ctx
  const ready = mustOpen === 0
  const done = entries.filter(entry => entry.state !== 'open').length
  const skipped = entries.filter(entry => entry.state === 'skipped')
  const firstOpen = entries.findIndex(entry => entry.state === 'open')
  const what = noun(entries)

  /** Tasks the AI can fill in bulk: open tasks that are short of questions. Ticked by default; the teacher unticks the ones to skip. */
  const fillable = [
    ...new Set(entries.filter(entry => entry.state === 'open' && entry.issue.taskId && entry.issue.fix === 'fill-questions').map(entry => entry.issue.taskId as number)),
  ]
  const [unticked, setUnticked] = useState<number[]>([])
  const picked = fillable.filter(id => !unticked.includes(id))
  const allPicked = fillable.length > 0 && picked.length === fillable.length
  const toggleOne = (id: number) => setUnticked(current => (current.includes(id) ? current.filter(item => item !== id) : [...current, id]))
  const toggleAll = () => setUnticked(allPicked ? fillable : [])

  if (ready) {
    return (
      <>
        <div className="lpm-body">
          <Crumbs items={[{ label: 'Lộ trình' }]} />
          <h2>Tổng quan lộ trình</h2>
          <p className="lpm-sub">
            {weeks.length} tuần · {weeks.reduce((sum, item) => sum + item.tasks.length, 0)} nhiệm vụ ·{' '}
            {weeks.reduce((sum, item) => sum + item.tasks.reduce((inner, task) => inner + haveQuestions(task), 0), 0)} câu hỏi
          </p>
          <section className="lpm-banner is-ready">
            <span className="lpm-banner-icon">
              <Icon name="check" />
            </span>
            <div>
              <strong>Sẵn sàng giao bài</strong>
              <p>Không còn {what} cần sửa</p>
            </div>
          </section>
          <h3>Theo tuần</h3>
          <div className="lpm-weeklist">
            {weeks.map(item => (
              <button key={item.week} type="button" className="lpm-weekrow" onClick={() => ctx.goTo({ week: item.week })}>
                <Icon name="check" />
                <span className="lpm-weekrow-main">
                  <strong>
                    Tuần {item.week}
                    {item.title && ` · ${item.title}`}
                  </strong>
                  <small>{weekSpanLabel(ctx.draft.start, item.week)}</small>
                </span>
                <span className="lpm-weekrow-end">
                  {item.tasks.length} nhiệm vụ · {item.tasks.reduce((sum, task) => sum + haveQuestions(task), 0)} câu
                </span>
                <i aria-hidden="true">›</i>
              </button>
            ))}
          </div>
          {skipped.length > 0 && (
            <article className="lpm-skipped">
              <header>
                <strong>
                  <Icon name="eye" /> Đã bỏ qua {skipped.length} cảnh báo “Nên xem”
                </strong>
                <button type="button" onClick={() => ctx.unskip(skipped[0].issue.id)}>
                  Xem lại
                </button>
              </header>
              <p>{entryTitle(skipped[0].issue)}. Học sinh vẫn nhận bài như bình thường.</p>
            </article>
          )}
        </div>
        <Footer
          hint="Bạn sẽ xác nhận lần nữa trước khi gửi cho học sinh."
          main={{ label: 'Duyệt và giao', run: ctx.onContinue, tone: 'ok' }}
        />
      </>
    )
  }
  return (
    <>
      <div className="lpm-body lpm-body--list">
        <Crumbs items={[{ label: 'Lộ trình' }]} />
        <h2>{what === 'nhiệm vụ' ? 'Nhiệm vụ cần sửa' : 'Việc cần sửa'}</h2>
        <p className="lpm-sub">
          {entries.length} {what} · {done} đã xong
        </p>
        {fillable.length > 0 && (
          <label className="lpm-pickall">
            <input type="checkbox" checked={allPicked} onChange={toggleAll} />
            <span>Chọn tất cả</span>
            <small>
              {picked.length}/{fillable.length} đã chọn
            </small>
          </label>
        )}
        <div className="lpm-list">
          {entries.map((entry, index) => {
            const open = entry.state === 'open'
            const taskId = entry.issue.taskId
            const pickable = taskId !== undefined && fillable.includes(taskId)
            return (
              <div key={entry.issue.id} className="lpm-task-row">
                {pickable ? (
                  <input
                    type="checkbox"
                    className="lpm-task-check"
                    aria-label={`Chọn ${issueLabel(ctx.weeks, entry.issue)}`}
                    checked={!unticked.includes(taskId)}
                    onChange={() => toggleOne(taskId)}
                  />
                ) : (
                  <span className={`lpm-task-check-gap ${open ? '' : 'is-ok'}`} aria-hidden="true">
                    {!open && <Icon name="check" />}
                  </span>
                )}
                <button
                  type="button"
                  data-open={open}
                  className={`lpm-task lpm-task--compact ${open ? '' : 'is-done'} ${index === firstOpen ? 'is-next' : ''} ${entry.issue.severity === 'should' ? 'is-should' : ''}`}
                  title={open ? rowTag(entry.issue) : undefined}
                  onClick={() => ctx.jump(index)}
                >
                  <span className="lpm-task-mark">{index + 1}</span>
                  <span className="lpm-task-main">
                    <strong>{issueLabel(ctx.weeks, entry.issue)}</strong>
                    <small>Tuần {entry.issue.week}</small>
                  </span>
                  <span className={`lpm-task-status ${open ? '' : 'is-ok'}`}>{open ? rowTag(entry.issue) : entry.state === 'skipped' ? 'Đã bỏ qua' : 'Đã xong'}</span>
                  <i aria-hidden="true">{open ? '›' : ''}</i>
                </button>
              </div>
            )
          })}
        </div>
      </div>
      <Footer
        hint=""
        aside={{ label: `Tự sửa từng ${what}`, run: () => ctx.jump(Math.max(0, firstOpen)) }}
        main={
          fillable.length > 0
            ? {
                label: picked.length === fillable.length ? `AI tạo hàng loạt (${picked.length})` : `AI tạo cho ${picked.length} ${what}`,
                run: () => ctx.actions.fill(picked),
                tone: 'must',
                bolt: true,
                disabled: picked.length === 0,
              }
            : { label: `Sửa ${what} ${firstOpen + 1}`, run: () => ctx.jump(Math.max(0, firstOpen)), tone: 'must' }
        }
      />
    </>
  )
}

/* ---------- week / session / task ---------- */

/** A task row of the week list: name, short state and where its questions come from. */
function WeekTaskRow({ ctx, week, task, title }: { ctx: MapCtx; week: WeekSummary; task: Task; title: string }) {
  const index = ctx.entries.findIndex(entry => entry.state === 'open' && entry.issue.taskId === task.id)
  const need = requiredQuestions(task)
  const have = haveQuestions(task)
  const needs = index >= 0
  const slot = week.slots.find(item => item.tasks.some(entry => entry.id === task.id))
  return (
    <button
      type="button"
      className={`lpm-task lpm-task--sub ${needs ? '' : 'is-done'}`}
      onClick={() =>
        needs
          ? ctx.jump(index)
          : ctx.goTo({ week: week.week, lessonId: slot?.lesson.id, sessionIndex: slot?.sessionIndex, taskId: task.id })
      }
    >
      <span className="lpm-task-mark">{needs ? index + 1 : <Icon name="check" />}</span>
      <span className="lpm-task-main">
        <strong>{title}</strong>
      </span>
      <span className="lpm-task-end">
        {needs ? (
          <b>
            Thiếu {need - have} câu
          </b>
        ) : (
          <small>
            Đủ {have}/{need} câu
          </small>
        )}
        {needs && <i aria-hidden="true">›</i>}
      </span>
    </button>
  )
}

/** One row per task, named after its topic only. */
function WeekTaskGroups({ ctx, week, tasks }: { ctx: MapCtx; week: WeekSummary; tasks: Task[] }) {
  return (
    <>
      {tasks.map(task => (
        <WeekTaskRow key={task.id} ctx={ctx} week={week} task={task} title={taskLabel(week, task)} />
      ))}
    </>
  )
}

export function WeekPanel({ ctx, week }: { ctx: MapCtx; week: WeekSummary }) {
  const [showOk, setShowOk] = useState(false)
  // Issues that belong to the week itself or to a session (no task to open); the task issues show as rows below.
  const levelEntries = ctx.entries.filter(entry => entry.issue.week === week.week && !entry.issue.taskId)
  const weekEntries = ctx.entries.filter(entry => entry.issue.week === week.week)
  const open = weekEntries.filter(entry => entry.state === 'open')
  const firstOpen = open[0]
  const openTaskIds = new Set(open.map(entry => entry.issue.taskId).filter((id): id is number => id !== undefined))
  const needFix = week.tasks.filter(task => openTaskIds.has(task.id))
  const fine = week.tasks.filter(task => !openTaskIds.has(task.id))
  const fixLabel = firstOpen ? `Sửa ${noun(ctx.entries)} đầu tiên` : 'Về tổng quan'
  return (
    <>
      <div className="lpm-body">
        <Crumbs items={[{ label: 'Lộ trình', onClick: () => ctx.goTo({}) }, { label: `Tuần ${week.week}` }]} />
        <div className="lpm-titlebar">
          <h2>
            Tuần {week.week}
            {week.title && ` · ${week.title}`}
          </h2>
        </div>
        <p className="lpm-sub">
          {weekSpanLabel(ctx.draft.start, week.week)} · {week.tasks.length} nhiệm vụ
        </p>
        {week.status === 'empty' && <p className="lpm-note">Tuần này chưa có bài học nào.</p>}
        {levelEntries.length > 0 && (
          <>
            <h3>
              Vấn đề của tuần <span className="lpm-count">{levelEntries.filter(entry => entry.state === 'open').length}</span>
            </h3>
            <IssueList entries={levelEntries} week={week} ctx={ctx} />
          </>
        )}
        {needFix.length > 0 && (
          <>
            <div className="lpm-weekhead">
              <h3>Cần sửa ({needFix.length})</h3>
            </div>
            <div className="lpm-list">
              <WeekTaskGroups ctx={ctx} week={week} tasks={needFix} />
            </div>
          </>
        )}
        {fine.length > 0 && (
          <>
            <button type="button" className="lpm-fold" aria-expanded={showOk} onClick={() => setShowOk(value => !value)}>
              <i aria-hidden="true" className={showOk ? 'is-open' : ''}>
                ›
              </i>
              Đã ổn ({fine.length})
            </button>
            {showOk && (
              <div className="lpm-list">
                <WeekTaskGroups ctx={ctx} week={week} tasks={fine} />
              </div>
            )}
          </>
        )}
      </div>
      <Footer
        hint=""
        main={
          firstOpen
            ? { label: fixLabel, run: () => ctx.jump(ctx.entries.indexOf(firstOpen)), tone: 'must' }
            : { label: fixLabel, run: () => ctx.goTo({}) }
        }
      />
    </>
  )
}

/** Short tag at the end of a question row: who wrote it. */
const SOURCE_LABELS: Record<Question['source'], string> = { 'AI tạo': 'AI', 'Giáo viên': 'Tự soạn', 'Kho đề': 'Kho đề' }

export function TaskPanel({ ctx, week, slot, task }: { ctx: MapCtx; week: WeekSummary; slot: SessionSlot; task: Task }) {
  const [menu, setMenu] = useState(false)
  const need = requiredQuestions(task)
  const have = haveQuestions(task)
  const missing = Math.max(0, need - have)
  const questions = task.questions ?? []
  const entry = ctx.entries.find(item => item.issue.taskId === task.id)
  const openIssue = entry?.state === 'open' ? entry.issue : undefined
  const aiCount = questions.filter(question => question.source === 'AI tạo').length
  const sources = taskSources(task)
  const nextIndex = nextOpen(ctx.entries, entry ? ctx.entries.indexOf(entry) : null)
  const back = () => ctx.goTo({ week: week.week })
  const edit = () => ctx.actions.editTask(slot.lesson.id, task.id)
  const fill = () => {
    const run = () => ctx.actions.fill([task.id])
    if (openIssue) ctx.act(openIssue, run)
    else run()
  }
  const done = missing === 0
  return (
    <>
      <div className="lpm-body lpm-body--list">
        <Crumbs
          items={[
            { label: 'Lộ trình', onClick: () => ctx.goTo({}) },
            { label: `Tuần ${week.week}`, onClick: back },
            { label: taskLabel(week, task) },
          ]}
        />
        <div className="lpm-titlebar">
          <h2>{taskLabel(week, task)}</h2>
          <div className="lpm-more">
            <button type="button" aria-label="Thêm thao tác" aria-expanded={menu} onClick={() => setMenu(value => !value)}>
              ⋯
            </button>
            {menu && (
              <ul role="menu">
                <li>
                  <button type="button" role="menuitem" onClick={() => (setMenu(false), edit())}>
                    Sửa nhiệm vụ
                  </button>
                </li>
              </ul>
            )}
          </div>
        </div>
        <p className={`lpm-qline ${done ? 'is-done' : ''}`}>
          {done ? `Đủ ${have}/${need} câu${sources ? ` · ${sources}` : ''}` : `Còn thiếu ${missing} câu`}
          {done && entry && ctx.canUndo(entry.issue.id) && (
            <button type="button" onClick={() => ctx.undo(entry.issue.id)}>
              Hoàn tác
            </button>
          )}
        </p>
        {done && aiCount > 0 && <p className="lpm-note">AI đã tạo {aiCount} câu. Hãy xem lại trước khi giao bài.</p>}
        <ol className="lpm-qlist">
          {questions.map((question, index) => (
            <li key={question.id ?? index}>
              <button type="button" onClick={() => ctx.actions.editQuestion(slot.lesson.id, task.id, index)}>
                <b>{index + 1}</b>
                <span>{question.text}</span>
                <small>{SOURCE_LABELS[question.source]}</small>
              </button>
            </li>
          ))}
          {Array.from({ length: missing }, (_, slotIndex) => {
            const position = have + slotIndex
            return (
              <li key={`empty-${position}`} className="lpm-qempty">
                <b>{position + 1}</b>
                <span>Câu {position + 1} · trống</span>
                <button type="button" onClick={fill}>
                  AI soạn
                </button>
                <button type="button" onClick={() => ctx.actions.editQuestion(slot.lesson.id, task.id, position)}>
                  Tự soạn
                </button>
              </li>
            )
          })}
        </ol>
      </div>
      <Footer
        hint=""
        main={
          !done
            ? { label: `AI tạo ${missing} câu còn thiếu`, run: fill, tone: 'must', bolt: true }
            : nextIndex >= 0
              ? { label: 'Việc tiếp theo', run: () => ctx.jump(nextIndex), tone: 'must' }
              : { label: 'Xong · quay về map', run: () => ctx.goTo({}) }
        }
      />
    </>
  )
}
