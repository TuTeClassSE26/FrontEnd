import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { LearningPathSetup, tomorrowISO } from './LearningPathSetup'
import { LearningPathPurpose } from './LearningPathPurpose'
import { LearningPathProgress } from './LearningPathProgress'
import { LearningPathBuildPlan } from './LearningPathBuildPlan'
import { LearningPathBuildSummary } from './LearningPathBuildSummary'
import { LearningPathOverview } from './LearningPathOverview'
import { LearningPathTaskModal } from './LearningPathTaskModal'
import { LearningPathQuestionModal } from './LearningPathQuestionModal'
import { LearningPathSessionEditor } from './LearningPathSessionEditor'
import { LearningPathConfirm } from './LearningPathConfirm'
import { LearningPathReview } from './LearningPathReview'
import { LearningPathRewards } from './LearningPathRewards'
import { LearningPathGroupPicker } from './LearningPathGroupPicker'
import { LearningPathProfilePanel } from './LearningPathProfilePanel'
import {
  classOptions,
  lessonsFor,
  readDraft,
  storeKey,
  studentProfiles,
  subjectScopes,
} from '../data/learningPathSampleData'
import { generatePlan } from '../utils/generatePlan'
import { removeSession } from '../utils/removeSession'
import { removeWeek } from '../utils/removeWeek'
import { buildQuestions } from '../data/learningPathQuestionBank'
import { haveQuestions, missingQuestions, sessionSlots } from '../utils/planMetrics'
import type { Draft, Lesson, Question, Task } from '../types/learningPath.types'

type BuildModal =
  | { kind: 'task'; lessonId: number; task: Task; isNew: boolean }
  | { kind: 'session'; lessonId: number; sessionIndex: number }
  | { kind: 'question'; lessonId: number; taskId: number; index: number }
  | { kind: 'delete'; lessonId: number; taskId: number }
  | { kind: 'deleteSession'; lessonId: number; sessionIndex: number }
  | { kind: 'deleteWeek'; week: number }
  | { kind: 'reward' }

export function LearningPathWorkspace() {
  const [draft, setDraft] = useState<Draft>(readDraft)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [highestStep, setHighestStep] = useState<1 | 2 | 3 | 4>(1)
  const [week, setWeek] = useState(2)
  const [buildView, setBuildView] = useState<'plan' | 'overview'>('plan')
  const [drawer, setDrawer] = useState<'group' | 'profile' | null>(null)
  const [modal, setModal] = useState<BuildModal | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [publishError, setPublishError] = useState(false)
  const selected = draft.lessons.filter(item => item.selected)
  const sessions = selected.reduce((sum, item) => sum + item.sessions, 0)
  const tasks = selected.reduce((sum, item) => sum + item.tasks.length, 0)
  const planReady =
    selected.length > 0 &&
    selected.every(item => item.tasks.length > 0 && item.topics?.some(topic => topic.selected)) &&
    Array.from(
      { length: draft.weeks },
      (_, index) =>
        selected.filter(item => item.week === index + 1).reduce((sum, item) => sum + item.sessions, 0) <=
        (draft.sessionsPerWeek ?? 7),
    ).every(Boolean)
  const currentClass = classOptions[draft.className as keyof typeof classOptions] ?? classOptions['10A1']
  const canGenerate = !!(
    draft.className &&
    draft.subject &&
    draft.start &&
    draft.start >= tomorrowISO() &&
    selected.length &&
    selected.some(item => item.topics?.some(topic => topic.selected))
  )
  const update = (patch: Partial<Draft>) => setDraft(current => ({ ...current, ...patch }))
  const updateLesson = (id: number, patch: Partial<Lesson>) =>
    setDraft(current => ({
      ...current,
      lessons: current.lessons.map(item => (item.id === id ? { ...item, ...patch } : item)),
    }))
  const updateTasks = (change: (task: Task) => Task) =>
    setDraft(current => ({
      ...current,
      lessons: current.lessons.map(item => ({ ...item, tasks: item.tasks.map(change) })),
    }))
  const findLesson = (id: number) => draft.lessons.find(item => item.id === id)
  const findTask = (lessonId: number, taskId: number) => findLesson(lessonId)?.tasks.find(item => item.id === taskId)
  const closeModal = () => setModal(null)

  function chooseClass(className: string) {
    const next = classOptions[className as keyof typeof classOptions]
    if (!next) return
    const scope = subjectScopes[next.subject][0]
    update({
      className,
      subject: next.subject,
      scope,
      student: next.students[0],
      groupMembers: next.students.slice(0, 2),
      lessons: lessonsFor(next.subject, scope, draft.weeks),
    })
  }
  // The draft is saved on this browser as the teacher edits, so no manual "save draft" button is needed.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(storeKey, JSON.stringify(draft))
      } catch {
        /* storage full or blocked: the in-memory draft keeps working */
      }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [draft])
  function save() {
    localStorage.setItem(storeKey, JSON.stringify(draft))
    setNotice('Đã lưu bản nháp trên trình duyệt này.')
  }
  function addTask(lessonId: number, sessionIndex: number) {
    const item = findLesson(lessonId)
    if (!item) return
    const nextId = Math.max(0, ...draft.lessons.flatMap(entry => entry.tasks.map(value => value.id))) + 1
    const task: Task = {
      id: nextId,
      title: 'Nhiệm vụ mới',
      topic: item.topics?.find(topic => topic.selected)?.title ?? item.title,
      difficulty: 'Cơ bản',
      method: 'Trắc nghiệm',
      source: 'Giáo viên tạo',
      done: false,
      ai: false,
      sessionIndex,
      questionCount: 6,
      questions: [],
    }
    setModal({ kind: 'task', lessonId, task, isNew: true })
  }
  /** Writes a task back into the plan; it may have been moved to another session or lesson in the modal. */
  function saveTask(
    next: Task,
    isNew: boolean,
    target: { lessonId: number; sessionIndex: number },
    openQuestion?: number,
  ) {
    const placed: Task = { ...next, sessionIndex: target.sessionIndex, ai: false, edited: !isNew }
    setDraft(current => ({
      ...current,
      lessons: current.lessons.map(item => {
        const exists = item.tasks.some(entry => entry.id === placed.id)
        if (item.id !== target.lessonId) {
          return exists ? { ...item, tasks: item.tasks.filter(entry => entry.id !== placed.id) } : item
        }
        return {
          ...item,
          tasks: exists ? item.tasks.map(entry => (entry.id === placed.id ? placed : entry)) : [...item.tasks, placed],
        }
      }),
    }))
    if (openQuestion !== undefined) {
      setModal({ kind: 'question', lessonId: target.lessonId, taskId: next.id, index: openQuestion })
      return
    }
    setModal(null)
    setNotice(isNew ? 'Đã thêm nhiệm vụ.' : 'Đã lưu nhiệm vụ.')
  }
  function deleteTask(taskId: number) {
    setDraft(current => ({
      ...current,
      lessons: current.lessons.map(item => ({ ...item, tasks: item.tasks.filter(entry => entry.id !== taskId) })),
    }))
    setSelectedIds(current => current.filter(id => id !== taskId))
    if (expandedId === taskId) setExpandedId(null)
    setModal(null)
    setNotice('Đã xóa nhiệm vụ.')
  }
  /** AI fills the missing questions of the given tasks; with no ids it fills every task of the plan. */
  function fillMissing(ids: number[]) {
    updateTasks(task => {
      const missing = missingQuestions(task)
      if (!missing || (ids.length > 0 && !ids.includes(task.id))) return task
      return {
        ...task,
        questions: [
          ...(task.questions ?? []),
          ...buildQuestions(task.topic, task.method, missing, 'AI tạo', haveQuestions(task)),
        ],
      }
    })
    setSelectedIds([])
    setNotice('AI đã tạo các câu còn thiếu.')
  }
  /** Replaces the question at `index`, or removes it when `question` is null. */
  function saveQuestion(taskId: number, index: number, question: Question | null) {
    updateTasks(task => {
      if (task.id !== taskId) return task
      const list = [...(task.questions ?? [])]
      if (question) list[index] = question
      else list.splice(index, 1)
      return { ...task, questions: list, edited: true }
    })
  }
  function goEdit(id: number) {
    setWeek(findLesson(id)?.week ?? 1)
    setBuildView('plan')
    setStep(3)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function openReward() {
    setModal({ kind: 'reward' })
  }

  const modalLesson = modal && 'lessonId' in modal ? findLesson(modal.lessonId) : undefined
  const modalSlots = modalLesson ? sessionSlots(draft, modalLesson.week) : []
  const questionTask = modal?.kind === 'question' ? findTask(modal.lessonId, modal.taskId) : undefined
  const question = modal?.kind === 'question' ? questionTask?.questions?.[modal.index] : undefined
  const lessonsOfDeletedWeek =
    modal?.kind === 'deleteWeek' ? draft.lessons.filter(item => item.selected && item.week === modal.week) : []
  const sessionsOfDeletedWeek = lessonsOfDeletedWeek.reduce((sum, item) => sum + item.sessions, 0)
  const sessionToDelete =
    modal?.kind === 'deleteSession' && modalLesson
      ? modalSlots.find(slot => slot.lesson.id === modalLesson.id && slot.sessionIndex === modal.sessionIndex)
      : undefined
  // Edit drawers push the page to the left instead of covering it; confirmations stay centered over it.
  const pushed = step === 3 && !!modal && modal.kind !== 'delete' && modal.kind !== 'deleteSession' && modal.kind !== 'deleteWeek'
  const deleteTarget = modal?.kind === 'delete' ? findTask(modal.lessonId, modal.taskId) : undefined
  const slotOf = (lesson: Lesson, taskId: number) =>
    modalSlots.find(slot => slot.lesson.id === lesson.id && slot.tasks.some(entry => entry.id === taskId))

  return (
    <div
      className={`lp-shell ${drawer === 'profile' ? 'lp-shell--profile' : ''} ${pushed ? 'lp-shell--pushed' : ''} ${pushed && modal?.kind === 'reward' ? 'lp-shell--pushed-wide' : ''}`}
      style={pushed ? ({ '--lp-drawer-w': modal?.kind === 'reward' ? '640px' : '560px' } as CSSProperties) : undefined}
    >
      <main className="lp-main">
        <LearningPathProgress
          step={step}
          highestStep={highestStep}
          onNavigate={target => {
            setDrawer(null)
            setModal(null)
            setStep(target)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
        {notice && (
          <div className="lp-notice lp-notice-compact" role="status">
            {notice}
            <button onClick={() => setNotice('')} aria-label="Đóng thông báo">
              ×
            </button>
          </div>
        )}
        {step === 1 && (
          <LearningPathPurpose
            draft={draft}
            update={patch => {
              update(patch)
              setHighestStep(1)
            }}
            onContinue={() => {
              setStep(2)
              setHighestStep(current => Math.max(current, 2) as 1 | 2 | 3 | 4)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}
        {step === 2 && (
          <LearningPathSetup
            draft={draft}
            students={currentClass.students}
            profile={studentProfiles[draft.student]}
            canGenerate={canGenerate}
            loading={loading}
            update={update}
            updateLesson={updateLesson}
            chooseClass={chooseClass}
            openDrawer={setDrawer}
            generate={() => {
              if (!canGenerate || loading) return
              setLoading(true)
              window.setTimeout(() => {
                const plan = generatePlan(draft)
                setDraft(plan)
                setSelectedIds([])
                setExpandedId(null)
                setModal(null)
                setStep(3)
                setHighestStep(3)
                setWeek(plan.lessons.find(item => item.selected)?.week ?? 1)
                setLoading(false)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }, 250)
            }}
            onBack={() => setStep(1)}
          />
        )}
        {step === 3 && (
          <div className="lp-bp">
            <div className="lp-bp-tabs" role="tablist">
              <button
                role="tab"
                type="button"
                aria-selected={buildView === 'plan'}
                className={buildView === 'plan' ? 'is-active' : ''}
                onClick={() => setBuildView('plan')}
              >
                Kế hoạch theo tuần
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={buildView === 'overview'}
                className={buildView === 'overview' ? 'is-active' : ''}
                onClick={() => setBuildView('overview')}
              >
                Tổng nội dung & phân bổ
              </button>
            </div>
            {buildView === 'overview' ? (
              <LearningPathOverview draft={draft} />
            ) : (
              <>
                <LearningPathBuildSummary
                  draft={draft}
                  week={week}
                  selectedIds={selectedIds}
                  onSelect={setSelectedIds}
                  onGenerate={() => fillMissing(selectedIds)}
                />
                <LearningPathBuildPlan
                  onOpenProfile={() => setDrawer('profile')}
                  draft={draft}
                  week={week}
                  selectedIds={selectedIds}
                  expandedId={expandedId}
                  onWeek={setWeek}
                  onAddWeek={() => update({ weeks: draft.weeks + 1 })}
                  onDeleteWeek={target => setModal({ kind: 'deleteWeek', week: target })}
                  onAddSession={target => {
                    const last = draft.lessons.filter(item => item.selected && item.week === target).at(-1)
                    if (last) updateLesson(last.id, { sessions: last.sessions + 1 })
                  }}
                  onAddTask={addTask}
                  onEditSession={(lessonId, sessionIndex) => setModal({ kind: 'session', lessonId, sessionIndex })}
                  onDeleteSession={(lessonId, sessionIndex) => setModal({ kind: 'deleteSession', lessonId, sessionIndex })}
                  onEditTask={(lessonId, taskId) => {
                    const task = findTask(lessonId, taskId)
                    if (task) setModal({ kind: 'task', lessonId, task, isNew: false })
                  }}
                  onDeleteTask={(lessonId, taskId) => setModal({ kind: 'delete', lessonId, taskId })}
                  onSelect={setSelectedIds}
                  onExpand={setExpandedId}
                  onGenerate={fillMissing}
                  onEditQuestion={(lessonId, taskId, index) => setModal({ kind: 'question', lessonId, taskId, index })}
                  onOverview={() => setBuildView('overview')}
                />
              </>
            )}
            <div className="lp-bp-reward">
              <div>
                <strong>Phần thưởng học tập</strong>
                <p>
                  Tùy chọn ·{' '}
                  {draft.reward
                    ? `${draft.rewards?.filter(item => item.enabled !== false).length ?? 0} phần thưởng đang bật`
                    : 'Chưa bật'}
                </p>
              </div>
              <button type="button" onClick={openReward}>
                Thiết lập phần thưởng
                <ArrowRightOutlined aria-hidden="true" />
              </button>
            </div>
            <footer className="lp-footer">
              <button type="button" className="lp-setup-back" onClick={() => setStep(2)}>
                <ArrowLeftOutlined aria-hidden="true" />
                <span>Quay lại</span>
              </button>
              <div>
                <button
                  type="button"
                  className="lp-setup-back lp-setup-next"
                  onClick={() => {
                    setModal(null)
                    setStep(4)
                    setHighestStep(4)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                >
                  <span>Tiếp tục</span>
                  <ArrowRightOutlined aria-hidden="true" />
                </button>
              </div>
            </footer>
          </div>
        )}
        {step === 4 && (
          <LearningPathReview
            draft={draft}
            selected={selected}
            sessions={sessions}
            tasks={tasks}
            planReady={planReady}
            published={publishError}
            onEdit={goEdit}
            onSave={save}
            onPublish={() => {
              save()
              setPublishError(true)
            }}
            onBack={() => setStep(3)}
          />
        )}
      </main>

      {step === 3 && modal?.kind === 'task' && modalLesson && (
        <LearningPathTaskModal
          key={modal.task.id}
          lesson={modalLesson}
          task={modal.task}
          isNew={modal.isNew}
          slots={modalSlots}
          week={modalLesson.week}
          onSave={(next, target, openQuestion) => saveTask(next, modal.isNew, target, openQuestion)}
          onDelete={() => (modal.isNew ? closeModal() : deleteTask(modal.task.id))}
          onClose={closeModal}
          onOpenQuestion={index =>
            setModal({ kind: 'question', lessonId: modalLesson.id, taskId: modal.task.id, index })
          }
        />
      )}
      {step === 3 && modal?.kind === 'session' && modalLesson && (
        <LearningPathSessionEditor
          key={`${modalLesson.id}-${modal.sessionIndex}`}
          slot={
            modalSlots.find(slot => slot.lesson.id === modalLesson.id && slot.sessionIndex === modal.sessionIndex) ??
            modalSlots[0]
          }
          slots={modalSlots}
          week={modalLesson.week}
          start={draft.start}
          planned={draft.weekdays}
          defaultMinutes={draft.sessionMinutes}
          onClose={closeModal}
          onAddTask={() => {
            closeModal()
            addTask(modalLesson.id, modal.sessionIndex)
          }}
          onSave={(weekday, duration) => {
            // Pin the current day of every session of the week, so only the edited one moves.
            const pinned = new Map(modalSlots.map(item => [item.key, item.weekday]))
            const editedKey = `${modalLesson.id}-${modal.sessionIndex}`
            pinned.set(editedKey, weekday)
            setDraft(current => ({
              ...current,
              lessons: current.lessons.map(item => {
                if (!item.selected || item.week !== modalLesson.week) return item
                const details = { ...item.sessionDetails }
                for (let index = 1; index <= item.sessions; index += 1) {
                  const day = pinned.get(`${item.id}-${index}`)
                  if (day === undefined) continue
                  const known = details[index]
                  details[index] = {
                    title: known?.title ?? item.title,
                    goal: known?.goal ?? item.goal ?? '',
                    duration: `${item.id}-${index}` === editedKey ? duration : known?.duration,
                    weekday: day,
                  }
                }
                return { ...item, sessionDetails: details }
              }),
            }))
            closeModal()
            setNotice('Đã lưu buổi học.')
          }}
        />
      )}
      {step === 3 && modal?.kind === 'question' && modalLesson && questionTask && question && (
        <LearningPathQuestionModal
          key={questionTask.id}
          task={questionTask}
          question={question}
          index={modal.index}
          total={questionTask.questions?.length ?? 0}
          week={modalLesson.week}
          sessionNumber={slotOf(modalLesson, questionTask.id)?.number ?? 1}
          onClose={closeModal}
          onSave={next => {
            saveQuestion(questionTask.id, modal.index, next)
            closeModal()
            setNotice('Đã lưu câu hỏi.')
          }}
          onDelete={() => {
            saveQuestion(questionTask.id, modal.index, null)
            closeModal()
            setNotice('Đã xóa câu hỏi. Bạn có thể nhờ AI tạo câu thay thế.')
          }}
          onReplace={() => {
            const [next] = buildQuestions(
              questionTask.topic,
              questionTask.method,
              1,
              'Kho đề',
              haveQuestions(questionTask) + modal.index,
            )
            saveQuestion(questionTask.id, modal.index, next)
            setNotice('Đã thay bằng câu khác từ kho đề.')
          }}
          onMove={offset => setModal({ ...modal, index: modal.index + offset })}
        />
      )}
      {step === 3 && modal?.kind === 'deleteWeek' && (
        <LearningPathConfirm
          title={`Xóa tuần ${modal.week}?`}
          message={[
            lessonsOfDeletedWeek.length > 0
              ? `${lessonsOfDeletedWeek.length} bài học (${sessionsOfDeletedWeek} buổi) của tuần này sẽ được chuyển sang tuần ${modal.week > 1 ? modal.week - 1 : 1}, bạn có thể chỉnh lại sau.`
              : 'Tuần này chưa có bài học.',
            'Các tuần sau được đánh số lại.',
          ].join(' ')}
          cancelLabel="Giữ lại"
          confirmLabel="Xóa tuần"
          onCancel={closeModal}
          onConfirm={() => {
            const result = removeWeek(draft, modal.week)
            setDraft(result.draft)
            setSelectedIds([])
            setExpandedId(null)
            setWeek(current => Math.min(result.draft.weeks, current === modal.week ? result.target : current > modal.week ? current - 1 : current))
            closeModal()
            setNotice(
              `Đã xóa tuần ${modal.week}${result.moved ? `, chuyển ${result.moved} bài học sang tuần ${result.target}` : ''}.`,
            )
          }}
        />
      )}
      {step === 3 && modal?.kind === 'deleteSession' && sessionToDelete && (
        <LearningPathConfirm
          title={`Xóa buổi ${sessionToDelete.number}?`}
          message={[
            sessionToDelete.tasks.length > 0
              ? `${sessionToDelete.tasks.length} nhiệm vụ của buổi này sẽ được chuyển sang các buổi còn lại trong tuần, ưu tiên buổi còn nhiều thời gian trống nhất.`
              : 'Buổi này chưa có nhiệm vụ.',
            'Các buổi sau được đánh số lại và thời lượng từng buổi được tính lại.',
            sessionToDelete.lesson.sessions <= 1 ? `Bài "${sessionToDelete.lesson.title}" không còn buổi nào nên sẽ được gỡ khỏi lộ trình.` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          cancelLabel="Giữ lại"
          confirmLabel="Xóa buổi"
          onCancel={closeModal}
          onConfirm={() => {
            const result = removeSession(draft, sessionToDelete.lesson.id, sessionToDelete.sessionIndex)
            setDraft(result.draft)
            setSelectedIds([])
            closeModal()
            const week = sessionToDelete.lesson.week
            const over = sessionSlots(result.draft, week).filter(slot => slot.minutes > slot.capacity).length
            setNotice(
              `Đã xóa buổi${result.moved ? `, chuyển ${result.moved} nhiệm vụ sang các buổi còn lại` : ''}.${
                over ? ` Còn ${over} buổi vượt thời lượng, bạn có thể bớt câu hoặc thêm buổi.` : ''
              }`,
            )
          }}
        />
      )}
      {step === 3 && modal?.kind === 'delete' && deleteTarget && (
        <LearningPathConfirm
          title="Xóa nhiệm vụ?"
          message="Nhiệm vụ sẽ được gỡ khỏi buổi học."
          cancelLabel="Giữ lại"
          confirmLabel="Xóa nhiệm vụ"
          onCancel={closeModal}
          onConfirm={() => deleteTask(deleteTarget.id)}
        />
      )}
      {step === 3 && modal?.kind === 'reward' && (
        <LearningPathRewards
          rewards={draft.rewards ?? []}
          onClose={closeModal}
          onSave={rewards => {
            update({ rewards, reward: rewards.some(item => item.enabled !== false) })
            closeModal()
            setNotice('Đã lưu phần thưởng.')
          }}
        />
      )}

      {drawer === 'profile' && (
        <LearningPathProfilePanel
          student={draft.student}
          className={draft.className}
          subject={draft.subject}
          profile={studentProfiles[draft.student]}
          lessons={draft.lessons}
          onClose={() => setDrawer(null)}
        />
      )}
      {drawer === 'group' && (
        <div className="lp-overlay lp-overlay--group">
          <aside className="lp-drawer lp-drawer--group">
            <header>
              <h2>Chỉnh nhóm học sinh</h2>
              <button onClick={() => setDrawer(null)} aria-label="Đóng">
                ×
              </button>
            </header>
            <LearningPathGroupPicker
              className={draft.className}
              students={currentClass.students}
              selected={draft.groupMembers}
              onChange={groupMembers => update({ groupMembers })}
              onDone={() => setDrawer(null)}
            />
          </aside>
        </div>
      )}
    </div>
  )
}
