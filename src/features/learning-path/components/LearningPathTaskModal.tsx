import { useState, type ReactNode } from 'react'
import {
  AimOutlined,
  AppstoreOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
  MinusOutlined,
  PlusOutlined,
  ThunderboltFilled,
  ThunderboltOutlined,
  EditOutlined,
} from '@ant-design/icons'
import { minutesPerQuestion, buildQuestions } from '../data/learningPathQuestionBank'
import type { Lesson, PlayMode, Question, Task } from '../types/learningPath.types'
import { requiredQuestions, taskMinutes, type SessionSlot } from '../utils/planMetrics'
import { LearningPathModal } from './LearningPathModal'

interface Props {
  lesson: Lesson
  task: Task
  isNew: boolean
  /** Sessions of the same week: the task keeps its session, and the time bar compares against that session. */
  slots: SessionSlot[]
  week: number
  /** `openQuestion` asks the screen to open that question for editing right after saving. */
  onSave: (task: Task, target: { lessonId: number; sessionIndex: number }, openQuestion?: number) => void
  onDelete: () => void
  onClose: () => void
  onOpenQuestion: (index: number) => void
}

const modes: { key: PlayMode; name: string; hint: string; icon: ReactNode }[] = [
  { key: 'flashcard', name: 'Flashcard', hint: 'Lật thẻ nhanh', icon: <ThunderboltFilled /> },
  { key: 'quiz', name: 'Quiz battle', hint: 'Chạy đua trả lời', icon: <AimOutlined /> },
  { key: 'fillin', name: 'Fill-in', hint: 'Điền vào ô trống', icon: <AppstoreOutlined /> },
  { key: 'quest', name: 'Quest', hint: 'Vượt nhiệm vụ theo bản đồ', icon: <EnvironmentOutlined /> },
]

const MAX_QUESTIONS = 50
const levelOf = (question: Question) =>
  question.level === 'Vận dụng cao'
    ? { label: 'Nâng cao', tone: 'advanced' }
    : question.level === 'Vận dụng'
      ? { label: 'Vận dụng', tone: 'apply' }
      : { label: 'Cơ bản', tone: 'know' }

/** Right-hand drawer to tune one task: how it is played, how many questions, how long, and which questions it has. */
export function LearningPathTaskModal({
  lesson,
  task,
  isNew,
  slots,
  week,
  onSave,
  onDelete,
  onClose,
  onOpenQuestion,
}: Props) {
  const home = slots.find(
    slot =>
      slot.lesson.id === lesson.id &&
      (slot.tasks.some(item => item.id === task.id) || (isNew && slot.sessionIndex === task.sessionIndex)),
  )
  const [value, setValue] = useState<Task>({ ...task, playMode: task.playMode ?? 'flashcard' })
  const [perText, setPerText] = useState(String(task.minutesPerQuestion ?? minutesPerQuestion(task.method)))
  const [confirm, setConfirm] = useState<'discard' | 'delete' | null>(null)

  const patch = (next: Partial<Task>) => setValue(current => ({ ...current, ...next }))
  const required = requiredQuestions(value)
  const questions = (value.questions ?? []).slice(0, required)
  const have = questions.length
  const missing = required - have
  const perQuestion = value.minutesPerQuestion ?? minutesPerQuestion(value.method)
  const minutes = taskMinutes(value)
  const capacity = home?.capacity ?? 45
  const others = Math.max(0, (home?.minutes ?? 0) - (isNew ? 0 : taskMinutes(task)))
  const free = capacity - others - minutes
  const span = Math.max(capacity, others + minutes)
  const changed = JSON.stringify(value) !== JSON.stringify({ ...task, playMode: task.playMode ?? 'flashcard' })
  const valid = value.title.trim().length > 0 && required >= 1 && perQuestion > 0

  const isEssay = value.method === 'Tự luận'
  const withQuestions = (list: Question[]) => patch({ questions: list })
  const aiAll = () =>
    withQuestions([...questions, ...buildQuestions(value.topic, value.method, missing, 'AI tạo', have)])
  const blankQuestion = (): Question => ({
    id: Date.now(),
    text: '',
    options: isEssay ? [] : ['', '', '', ''],
    answer: isEssay ? -1 : 0,
    level: 'Nhận biết',
    minutes: perQuestion,
    explanation: '',
    source: 'Giáo viên',
  })
  const target = { lessonId: lesson.id, sessionIndex: home?.sessionIndex ?? value.sessionIndex ?? 1 }
  const build = (list: Question[]): Task => ({
    ...value,
    title: value.title.trim(),
    questionCount: required,
    questions: list,
    duration: taskMinutes({ ...value, questionCount: required }),
    sessionIndex: target.sessionIndex,
  })
  const save = () => onSave(build(questions), target)
  const compose = () => {
    const list = [...questions, blankQuestion()]
    onSave(build(list), target, list.length - 1)
  }
  const requestClose = () => (changed || isNew ? setConfirm('discard') : onClose())

  return (
    <LearningPathModal
      title={
        <>
          <small className="lp-tm-crumb">
            Tuần {week} › Buổi {home?.number ?? 1} · {home?.dayLabel}
          </small>
          Sửa nhiệm vụ
        </>
      }
      onClose={requestClose}
      footer={
        confirm ? (
          <div className="lp-m-confirm" role="alertdialog">
            <div>
              <strong>{confirm === 'delete' ? 'Xóa nhiệm vụ?' : 'Chưa lưu nhiệm vụ'}</strong>
              <span>{confirm === 'delete' ? 'Nhiệm vụ sẽ được gỡ khỏi buổi học.' : 'Bỏ thay đổi vừa nhập?'}</span>
            </div>
            <button type="button" className="lp-m-btn" onClick={() => setConfirm(null)}>
              {confirm === 'delete' ? 'Giữ lại' : 'Tiếp tục sửa'}
            </button>
            <button type="button" className="lp-m-btn is-danger" onClick={confirm === 'delete' ? onDelete : onClose}>
              {confirm === 'delete' ? 'Xóa nhiệm vụ' : 'Bỏ thay đổi'}
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="lp-m-btn is-danger-outline" onClick={() => setConfirm('delete')}>
              <DeleteOutlined aria-hidden="true" /> 
            </button>
            <span className="lp-m-spacer" />
            <button type="button" className="lp-m-btn" onClick={requestClose}>
              Hủy
            </button>
            <button type="button" className="lp-m-btn is-primary" disabled={!valid || (!changed && !isNew)} onClick={save}>
              Lưu
            </button>
          </>
        )
      }
    >
      <label className="lp-m-field">
        <span className="lp-m-label">Tên nhiệm vụ</span>
        <input
          className="lp-m-title"
          aria-label="Tên nhiệm vụ"
          value={value.title}
          onChange={event => patch({ title: event.target.value })}
        />
      </label>

      <section className="lp-tm-section" aria-labelledby="tm-mode">
        <h3 id="tm-mode">Hình thức chơi</h3>
        <div className="lp-tm-modes" role="radiogroup" aria-labelledby="tm-mode">
          {modes.map(mode => (
            <button
              key={mode.key}
              type="button"
              role="radio"
              aria-checked={value.playMode === mode.key}
              className={`lp-tm-mode is-${mode.key} ${value.playMode === mode.key ? 'is-on' : ''}`}
              onClick={() => patch({ playMode: mode.key })}
            >
              <span className="lp-tm-mode-icon" aria-hidden="true">
                {mode.icon}
              </span>
              <span>
                <b>{mode.name}</b>
                <small>{mode.hint}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="lp-tm-section" aria-labelledby="tm-count">
        <h3 id="tm-count">Số câu và thời gian</h3>
        <div className="lp-tm-calc">
          <div className="lp-tm-calc-field">
            <span id="tm-count-label">Số câu</span>
            <div className="lp-tm-stepper">
              <button
                type="button"
                aria-label="Giảm số câu"
                disabled={required <= 1}
                onClick={() => patch({ questionCount: required - 1 })}
              >
                <MinusOutlined aria-hidden="true" />
              </button>
              <input
                type="number"
                min={1}
                max={MAX_QUESTIONS}
                aria-labelledby="tm-count-label"
                value={required}
                onChange={event =>
                  patch({ questionCount: Math.min(MAX_QUESTIONS, Math.max(1, Number(event.target.value) || 1)) })
                }
              />
              <button
                type="button"
                aria-label="Tăng số câu"
                onClick={() => patch({ questionCount: Math.min(MAX_QUESTIONS, required + 1) })}
              >
                <PlusOutlined aria-hidden="true" />
              </button>
            </div>
            <small>câu</small>
          </div>
          <span className="lp-tm-op" aria-hidden="true">
            ×
          </span>
          <div className="lp-tm-calc-field">
            <label htmlFor="tm-per">Thời gian / câu</label>
            <input
              id="tm-per"
              type="number"
              min={0.5}
              step={0.5}
              value={perText}
              aria-invalid={!(Number(perText) > 0)}
              onChange={event => {
                setPerText(event.target.value)
                const next = Number(event.target.value)
                if (next > 0) patch({ minutesPerQuestion: next })
              }}
            />
            <small>phút / câu</small>
          </div>
          <span className="lp-tm-op" aria-hidden="true">
            =
          </span>
          <div className="lp-tm-calc-result">
            <span>Thời lượng</span>
            <b>{minutes} phút</b>
            <small>nhiệm vụ này</small>
          </div>
        </div>

        <div className={`lp-tm-load ${free < 0 ? 'is-over' : ''}`}>
          <div className="lp-tm-load-head">
            <span>Thời lượng buổi</span>
            <b>{capacity} phút</b>
          </div>
          <div className="lp-tm-load-bar" aria-hidden="true">
            <i className="is-others" style={{ width: `${(others / span) * 100}%` }} />
            <i className="is-this" style={{ width: `${(minutes / span) * 100}%` }} />
          </div>
          <ul>
            <li>
              <i className="is-others" aria-hidden="true" /> Nhiệm vụ khác · {others} phút
            </li>
            <li>
              <i className="is-this" aria-hidden="true" /> Nhiệm vụ này · {minutes} phút
            </li>
          </ul>
          <div className="lp-tm-load-free">
            <span>{free < 0 ? 'Vượt' : 'Còn trống'}</span>
            <b>{Math.abs(free)} phút</b>
          </div>
        </div>
      </section>

      <section className="lp-tm-section" aria-labelledby="tm-questions">
        <div className="lp-tm-section-head">
          <h3 id="tm-questions">Câu hỏi</h3>
          <span>
            {have} / {required} đã xử lý
          </span>
        </div>
        <ol className="lp-tm-questions">
          {Array.from({ length: required }, (_, index) => {
            const question = questions[index]
            if (!question) {
              return (
                <li key={`empty-${index}`} className="is-missing">
                  <span className="lp-tm-no">{index + 1}</span>
                  <em>Chưa có câu hỏi</em>
                 
                  <button
                    type="button"
                    className="lp-m-btn"
                    aria-label={`Tự soạn câu ${index + 1}`}
                    title="Tự soạn câu hỏi"
                    onClick={compose}
                  >
                    <EditOutlined aria-hidden="true" />
                  </button>
                </li>
              )
            }
            const level = levelOf(question)
            return (
              <li key={question.id}>
                <button
                  type="button"
                  className="lp-tm-question"
                  disabled={changed}
                  title={changed ? 'Lưu nhiệm vụ trước khi sửa từng câu hỏi' : undefined}
                  aria-label={`Sửa câu ${index + 1}: ${question.text || 'chưa có đề bài'}`}
                  onClick={() => onOpenQuestion(index)}
                >
                  <span className="lp-tm-no">{index + 1}</span>
                  <span className="lp-tm-question-text">{question.text || 'Chưa nhập đề bài'}</span>
                  <span className={`lp-bp-tag is-${level.tone}`}>{level.label}</span>
                </button>
              </li>
            )
          })}
        </ol>
        {missing > 0 && (
          <div className="lp-tm-banner" role="status">
            <p>
              Còn <b>{missing}</b> câu chưa xử lý — áp dụng cho tất cả
            </p>
            <div>
              <button type="button" className="lp-m-btn" onClick={aiAll}>
                <ThunderboltOutlined aria-hidden="true" /> AI tạo tất cả
              </button>
              {have >= 1 && (
                <button type="button" className="lp-m-btn" onClick={() => patch({ questionCount: have })}>
                  <MinusOutlined aria-hidden="true" /> Giảm xuống {have} câu
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </LearningPathModal>
  )
}
