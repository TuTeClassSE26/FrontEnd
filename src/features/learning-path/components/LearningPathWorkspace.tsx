import { useEffect, useState, type CSSProperties } from 'react'
import { LearningPathSetup, tomorrowISO } from './LearningPathSetup'
import { LearningPathPurpose } from './LearningPathPurpose'
import { LearningPathProgress } from './LearningPathProgress'
import { LearningPathOverview } from './LearningPathOverview'
import { LearningPathMapView } from './LearningPathMapView'
import { LearningPathTaskModal } from './LearningPathTaskModal'
import { LearningPathQuestionModal } from './LearningPathQuestionModal'
import { LearningPathSessionEditor } from './LearningPathSessionEditor'
import { LearningPathPublishConfirm } from './LearningPathPublishConfirm'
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
import { buildQuestions } from '../data/learningPathQuestionBank'
import { haveQuestions, missingQuestions, sessionSlots } from '../utils/planMetrics'
import type { Draft, Lesson, Question, Task } from '../types/learningPath.types'

type BuildModal =
  | { kind: 'task'; lessonId: number; task: Task; isNew: boolean }
  | { kind: 'session'; lessonId: number; sessionIndex: number }
  | { kind: 'question'; lessonId: number; taskId: number; index: number }
  | { kind: 'publish' }

export function LearningPathWorkspace() {
  const [draft, setDraft] = useState<Draft>(readDraft)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [highestStep, setHighestStep] = useState<1 | 2 | 3>(1)
  const [buildView, setBuildView] = useState<'overview' | 'map'>('map')
  const [drawer, setDrawer] = useState<'group' | 'profile' | null>(null)
  const [modal, setModal] = useState<BuildModal | null>(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [approved, setApproved] = useState(false)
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
  function addTask(lessonId: number, sessionIndex: number, topic?: string) {
    const item = findLesson(lessonId)
    if (!item) return
    const nextId = Math.max(0, ...draft.lessons.flatMap(entry => entry.tasks.map(value => value.id))) + 1
    const task: Task = {
      id: nextId,
      title: 'Nhiệm vụ mới',
      topic: topic ?? item.topics?.find(entry => entry.selected)?.title ?? item.title,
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
    setModal(null)
    setNotice('Đã xóa nhiệm vụ.')
  }
  /** Moves a task to another session of the week, possibly in another lesson. */
  function moveTask(taskId: number, lessonId: number, sessionIndex: number) {
    setDraft(current => {
      const moving = current.lessons.flatMap(item => item.tasks).find(item => item.id === taskId)
      if (!moving) return current
      return {
        ...current,
        lessons: current.lessons.map(item => {
          const rest = item.tasks.filter(entry => entry.id !== taskId)
          return item.id === lessonId ? { ...item, tasks: [...rest, { ...moving, sessionIndex }] } : { ...item, tasks: rest }
        }),
      }
    })
    setNotice('Đã chuyển nhiệm vụ sang buổi khác.')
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

  const modalLesson = modal && 'lessonId' in modal ? findLesson(modal.lessonId) : undefined
  const modalSlots = modalLesson ? sessionSlots(draft, modalLesson.week) : []
  const questionTask = modal?.kind === 'question' ? findTask(modal.lessonId, modal.taskId) : undefined
  const question = modal?.kind === 'question' ? questionTask?.questions?.[modal.index] : undefined
  // Edit drawers push the page to the left instead of covering it; confirmations stay centered over it.
  const pushed = step === 3 && !!modal && modal.kind !== 'publish'
  const slotOf = (lesson: Lesson, taskId: number) =>
    modalSlots.find(slot => slot.lesson.id === lesson.id && slot.tasks.some(entry => entry.id === taskId))

  return (
    <div
      className={`lp-shell ${drawer === 'profile' ? 'lp-shell--profile' : ''} ${pushed ? 'lp-shell--pushed' : ''}`}
      style={pushed ? ({ '--lp-drawer-w': '560px' } as CSSProperties) : undefined}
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
        {notice && !(step === 3 && buildView === 'map') && (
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
              setHighestStep(current => Math.max(current, 2) as 1 | 2 | 3)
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
                setModal(null)
                setStep(3)
                setHighestStep(3)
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
                aria-selected={buildView === 'map'}
                className={buildView === 'map' ? 'is-active' : ''}
                onClick={() => setBuildView('map')}
              >
                Bản đồ lộ trình
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={buildView === 'overview'}
                className={buildView === 'overview' ? 'is-active' : ''}
                onClick={() => setBuildView('overview')}
              >
                Phân bổ nội dung
              </button>
            </div>
            <div className="lpm-host" hidden={buildView !== 'map'}>
              <LearningPathMapView
                draft={draft}
                saveQuestion={saveQuestion}
                onNotice={setNotice}
                onRewards={rewards => update({ rewards, rewardMode: 'custom', reward: rewards.some(item => item.enabled !== false) })}
                onRestore={setDraft}
                onContinue={() => {
                  setApproved(false)
                  setModal({ kind: 'publish' })
                }}
                addSession={target => {
                  const last = draft.lessons.filter(item => item.selected && item.week === target).at(-1)
                  if (last) updateLesson(last.id, { sessions: last.sessions + 1 })
                }}
                addTask={addTask}
                editSession={(lessonId, sessionIndex) => setModal({ kind: 'session', lessonId, sessionIndex })}
                editTask={(lessonId, taskId) => {
                  const task = findTask(lessonId, taskId)
                  if (task) setModal({ kind: 'task', lessonId, task, isNew: false })
                }}
                editQuestion={(lessonId, taskId, index) => setModal({ kind: 'question', lessonId, taskId, index })}
                fill={fillMissing}
                move={moveTask}
              />
            </div>
            {buildView === 'overview' && <LearningPathOverview draft={draft} />}
          </div>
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
      {step === 3 && modal?.kind === 'publish' && (
        <LearningPathPublishConfirm
          audience={draft.purpose === 'personal' ? draft.student : `${draft.audience} ${draft.className}`.trim()}
          weeks={draft.weeks}
          sessions={sessions}
          tasks={tasks}
          ready={planReady}
          done={approved}
          onCancel={closeModal}
          onConfirm={() => {
            save()
            setApproved(true)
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
