import { useState, type ReactNode } from 'react'
import {
  AimOutlined,
  CheckOutlined,
  CheckSquareFilled,
  DeleteOutlined,
  EditFilled,
  InfoCircleOutlined,
  LeftOutlined,
  PlusOutlined,
  RightOutlined,
  SwapOutlined,
} from '@ant-design/icons'
import type { Question, QuestionKind, Task, TopicLevel } from '../types/learningPath.types'
import { LearningPathModal } from './LearningPathModal'

interface Props {
  task: Task
  question: Question
  /** Position of the question inside the task, zero based. */
  index: number
  total: number
  week: number
  sessionNumber: number
  onSave: (question: Question) => void
  onDelete: () => void
  onReplace: () => void
  onMove: (offset: -1 | 1) => void
  onClose: () => void
}

const levels: TopicLevel[] = ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao']
const MAX_OPTIONS = 6
const kinds: { key: QuestionKind; name: string; hint: string; icon: ReactNode }[] = [
  { key: 'single', name: 'Một đáp án', hint: 'Chọn 1 trong N', icon: <AimOutlined /> },
  { key: 'multi', name: 'Nhiều đáp án', hint: 'Chọn nhiều đáp án đúng', icon: <CheckSquareFilled /> },
  { key: 'fill', name: 'Điền đáp án', hint: 'Nhập chính xác', icon: <EditFilled /> },
]

/** Right-hand drawer to edit one question of a task. */
export function LearningPathQuestionModal({
  task,
  question,
  index,
  total,
  week,
  sessionNumber,
  onSave,
  onDelete,
  onReplace,
  onMove,
  onClose,
}: Props) {
  const [value, setValue] = useState<Question>(question)
  // Moving to another question keeps this drawer mounted (no slide animation), so the form is reset here.
  const [shownId, setShownId] = useState(question.id)
  if (shownId !== question.id) {
    setShownId(question.id)
    setValue(question)
  }
  const patch = (next: Partial<Question>) => setValue(current => ({ ...current, ...next }))
  const isEssay = task.method === 'Tự luận'
  const kind: QuestionKind = value.kind ?? 'single'
  const changed = JSON.stringify(value) !== JSON.stringify(question)
  const filledIndexes = value.options.flatMap((option, position) => (option.trim() ? [position] : []))
  const correct = value.correct ?? []
  const hints = value.hints ?? []
  const valid =
    value.text.trim().length > 0 &&
    (isEssay ||
      (kind === 'fill'
        ? (value.fillAnswer ?? '').trim().length > 0
        : filledIndexes.length >= 2 &&
          (kind === 'multi'
            ? correct.some(position => filledIndexes.includes(position))
            : filledIndexes.includes(value.answer))))

  const setKind = (next: QuestionKind) => {
    if (next === kind) return
    const options = next !== 'fill' && value.options.length === 0 ? ['', '', '', ''] : value.options
    patch({
      kind: next,
      options,
      correct: next === 'multi' ? (correct.length ? correct : [value.answer]) : value.correct,
      answer: next === 'single' && kind === 'multi' ? (correct[0] ?? 0) : value.answer,
    })
  }
  const setOption = (position: number, text: string) =>
    patch({ options: value.options.map((option, i) => (i === position ? text : option)) })
  const removeOption = (position: number) =>
    patch({
      options: value.options.filter((_, i) => i !== position),
      answer: value.answer === position ? 0 : value.answer > position ? value.answer - 1 : value.answer,
      correct: correct.filter(item => item !== position).map(item => (item > position ? item - 1 : item)),
    })
  const toggleCorrect = (position: number) =>
    patch({ correct: correct.includes(position) ? correct.filter(item => item !== position) : [...correct, position] })
  const setHint = (position: number, text: string) =>
    patch({ hints: hints.map((hint, i) => (i === position ? text : hint)) })

  const nav = (
    <div className="lp-m-nav">
      <button
        type="button"
        aria-label="Câu trước"
        disabled={index === 0 || changed}
        title={changed ? 'Lưu hoặc hủy thay đổi trước khi chuyển câu' : undefined}
        onClick={() => onMove(-1)}
      >
        <LeftOutlined aria-hidden="true" />
      </button>
      <span>
        Câu {index + 1} / {total}
      </span>
      <button
        type="button"
        aria-label="Câu sau"
        disabled={index >= total - 1 || changed}
        title={changed ? 'Lưu hoặc hủy thay đổi trước khi chuyển câu' : undefined}
        onClick={() => onMove(1)}
      >
        <RightOutlined aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <LearningPathModal
      title={
        <>
          <small className="lp-tm-crumb">
            Tuần {week} › Buổi {sessionNumber} › {task.title}
          </small>
          Sửa câu hỏi
        </>
      }
      headerExtra={nav}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="lp-m-btn is-danger-outline" onClick={onDelete}>
            <DeleteOutlined aria-hidden="true" /> Xóa câu
          </button>
          <button type="button" className="lp-m-btn" onClick={onReplace}>
            <SwapOutlined aria-hidden="true" /> Thay câu khác
          </button>
          <span className="lp-m-spacer" />
          <button type="button" className="lp-m-btn" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="lp-m-btn is-primary" disabled={!valid || !changed} onClick={() => onSave(value)}>
            Lưu thay đổi
          </button>
        </>
      }
    >
      {value.source === 'Kho đề' && (
        <p className="lp-qm-source">
          <span className="lp-bp-tag is-bank">Kho đề</span>
          <InfoCircleOutlined aria-hidden="true" />
          Sửa ở đây không ảnh hưởng câu gốc trong kho
        </p>
      )}

      {!isEssay && (
        <div className="lp-m-field">
          <span className="lp-m-label" id="qm-kind">
            Loại câu
          </span>
          <div className="lp-qm-kinds" role="radiogroup" aria-labelledby="qm-kind">
            {kinds.map(item => (
              <button
                key={item.key}
                type="button"
                role="radio"
                aria-checked={kind === item.key}
                className={`lp-qm-kind is-${item.key} ${kind === item.key ? 'is-on' : ''}`}
                onClick={() => setKind(item.key)}
              >
                <span aria-hidden="true">{item.icon}</span>
                <b>{item.name}</b>
                <small>{item.hint}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="lp-m-field">
        <span className="lp-m-label">
          Đề bài <em>*</em>
        </span>
        <textarea aria-label="Đề bài" rows={3} value={value.text} onChange={event => patch({ text: event.target.value })} />
      </label>

      {!isEssay && kind !== 'fill' && (
        <fieldset className="lp-m-options">
          <legend className="lp-m-label">
            Đáp án <i>· {kind === 'multi' ? 'Tick các ô để chọn những đáp án đúng' : 'Bấm nút tròn để chọn đáp án đúng'}</i>
          </legend>
          {value.options.map((option, position) => {
            const checked = kind === 'multi' ? correct.includes(position) : value.answer === position
            return (
              <div key={position} className="lp-m-option">
                <button
                  type="button"
                  role={kind === 'multi' ? 'checkbox' : 'radio'}
                  aria-checked={checked}
                  aria-label={`Đáp án đúng: phương án ${position + 1}`}
                  className={`lp-qm-mark is-${kind} ${checked ? 'is-on' : ''}`}
                  onClick={() => (kind === 'multi' ? toggleCorrect(position) : patch({ answer: position }))}
                >
                  {checked && <CheckOutlined aria-hidden="true" />}
                </button>
                <input
                  aria-label={`Phương án ${position + 1}`}
                  value={option}
                  onChange={event => setOption(position, event.target.value)}
                />
                <button
                  type="button"
                  aria-label={`Xóa phương án ${position + 1}`}
                  disabled={value.options.length <= 2}
                  onClick={() => removeOption(position)}
                >
                  <DeleteOutlined aria-hidden="true" />
                </button>
              </div>
            )
          })}
          {value.options.length < MAX_OPTIONS && (
            <button type="button" className="lp-qm-add" onClick={() => patch({ options: [...value.options, ''] })}>
              <PlusOutlined aria-hidden="true" /> Thêm lựa chọn
            </button>
          )}
        </fieldset>
      )}

      {!isEssay && kind === 'fill' && (
        <label className="lp-m-field">
          <span className="lp-m-label">
            Đáp án <i>· học sinh phải nhập đúng như vậy</i>
          </span>
          <input
            aria-label="Đáp án chính xác"
            value={value.fillAnswer ?? ''}
            onChange={event => patch({ fillAnswer: event.target.value })}
          />
        </label>
      )}

      <div className="lp-m-field">
        <span className="lp-m-label">
          Gợi ý <i>· học sinh thấy lần lượt khi bấm trợ giúp</i>
        </span>
        <div className="lp-qm-hints">
          {hints.map((hint, position) => (
            <span key={position} className="lp-qm-hint">
              <input
                aria-label={`Gợi ý ${position + 1}`}
                placeholder="Nhập gợi ý"
                value={hint}
                onChange={event => setHint(position, event.target.value)}
              />
              <button
                type="button"
                aria-label={`Xóa gợi ý ${position + 1}`}
                onClick={() => patch({ hints: hints.filter((_, i) => i !== position) })}
              >
                <DeleteOutlined aria-hidden="true" />
              </button>
            </span>
          ))}
          <button type="button" className="lp-qm-add is-inline" onClick={() => patch({ hints: [...hints, ''] })}>
            <PlusOutlined aria-hidden="true" /> Thêm
          </button>
        </div>
      </div>

      <div className="lp-m-grid">
        <label className="lp-m-field">
          <span className="lp-m-label">Mức nhận thức</span>
          <select
            aria-label="Mức nhận thức"
            value={value.level}
            onChange={event => patch({ level: event.target.value as TopicLevel })}
          >
            {levels.map(level => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        <label className="lp-m-field">
          <span className="lp-m-label">
            Giải thích <i>· sau khi trả lời</i>
          </span>
          <input
            aria-label="Giải thích"
            placeholder="Nhập giải thích ngắn…"
            value={value.explanation}
            onChange={event => patch({ explanation: event.target.value })}
          />
        </label>
      </div>
    </LearningPathModal>
  )
}
