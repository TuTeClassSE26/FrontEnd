import { useState } from 'react'
import type { Question, QuestionKind, Task } from '../types/learningPath.types'
import { Crumbs, Footer } from './LearningPathMapParts'

const LETTERS = 'ABCDEF'
const MIN_ROWS = 4
const MAX_OPTIONS = 6
const KIND_NAMES: Record<QuestionKind, string> = { single: 'Một đáp án', multi: 'Nhiều đáp án', fill: 'Điền đáp án' }

type Props = {
  task: Task
  question: Question
  /** Position of the question inside the task, zero based. */
  index: number
  total: number
  /** Lộ trình › Tuần › Nhiệm vụ, each one a way back. */
  crumbs: { label: string; onClick?: () => void }[]
  onSave: (question: Question) => void
  onDelete: () => void
  onClose: () => void
}

/** Pads the options to the rows shown on screen; the empty ones are dropped again when saving. */
const withRows = (question: Question): Question =>
  question.kind === 'fill' || question.options.length >= MIN_ROWS
    ? question
    : { ...question, options: [...question.options, ...Array(MIN_ROWS - question.options.length).fill('')] }

/** Drops empty options and re-points the correct answer(s) at the remaining ones. */
function compact(question: Question): Question {
  if (question.kind === 'fill' || question.options.length === 0) return question
  const keep = question.options.flatMap((option, position) => (option.trim() ? [position] : []))
  const remap = (position: number) => keep.indexOf(position)
  return {
    ...question,
    options: keep.map(position => question.options[position]),
    answer: Math.max(0, remap(question.answer)),
    correct: question.correct?.map(remap).filter(position => position >= 0),
  }
}

/** Edits one question inside the map's side panel, in the same quiet style as the task list. */
export function MapQuestionPanel({ task, question, index, total, crumbs, onSave, onDelete, onClose }: Props) {
  const [value, setValue] = useState<Question>(() => withRows(question))
  // Moving on to the next question keeps this panel mounted, so the form is reset when the question changes.
  const [shownId, setShownId] = useState(question.id)
  const [explain, setExplain] = useState(!!question.explanation)
  if (shownId !== question.id) {
    setShownId(question.id)
    setValue(withRows(question))
    setExplain(!!question.explanation)
  }
  const patch = (next: Partial<Question>) => setValue(current => ({ ...current, ...next }))
  const isEssay = task.method === 'Tự luận'
  const kind: QuestionKind = value.kind ?? 'single'
  const correct = value.correct ?? []
  const filled = value.options.flatMap((option, position) => (option.trim() ? [position] : []))
  const valid =
    value.text.trim().length > 0 &&
    (isEssay ||
      (kind === 'fill'
        ? (value.fillAnswer ?? '').trim().length > 0
        : filled.length >= 2 && (kind === 'multi' ? correct.some(position => filled.includes(position)) : filled.includes(value.answer))))
  const hasNext = index + 1 < total

  const setKind = (next: QuestionKind) => {
    if (next === kind) return
    patch({
      kind: next,
      options: next !== 'fill' && value.options.length === 0 ? ['', '', '', ''] : value.options,
      correct: next === 'multi' ? (correct.length ? correct : [value.answer]) : value.correct,
      answer: next === 'single' && kind === 'multi' ? (correct[0] ?? 0) : value.answer,
    })
  }
  const setOption = (position: number, text: string) => patch({ options: value.options.map((option, i) => (i === position ? text : option)) })
  const choose = (position: number) =>
    kind === 'multi'
      ? patch({ correct: correct.includes(position) ? correct.filter(item => item !== position) : [...correct, position] })
      : patch({ answer: position })
  const save = () => valid && onSave(compact(value))

  return (
    <>
      <div
        className="lpm-body lpm-body--list lpm-qedit"
        onKeyDown={event => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            save()
          }
        }}
      >
        <Crumbs items={[...crumbs, { label: `Câu ${index + 1}` }]} />
        <h2>Câu {index + 1}</h2>

        <div className="lpm-qedit-form">
          <div className="lpm-qedit-field">
            <div className="lpm-qedit-label">
              <span>Câu hỏi</span>
              {!isEssay && (
                <select aria-label="Loại câu" value={kind} onChange={event => setKind(event.target.value as QuestionKind)}>
                  {(Object.keys(KIND_NAMES) as QuestionKind[]).map(key => (
                    <option key={key} value={key}>
                      {KIND_NAMES[key]}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <textarea aria-label="Câu hỏi" rows={3} value={value.text} autoFocus onChange={event => patch({ text: event.target.value })} />
          </div>

          {!isEssay && kind !== 'fill' && (
            <div className="lpm-qedit-field">
              <div className="lpm-qedit-label">
                <span>Đáp án</span>
                <small>{kind === 'multi' ? 'Bấm chữ cái để chọn các đáp án đúng' : 'Bấm chữ cái để chọn đáp án đúng'}</small>
              </div>
              {value.options.map((option, position) => {
                const on = kind === 'multi' ? correct.includes(position) : value.answer === position
                return (
                  <div key={position} className={`lpm-qedit-option ${on ? 'is-correct' : ''}`}>
                    <button
                      type="button"
                      role={kind === 'multi' ? 'checkbox' : 'radio'}
                      aria-checked={on}
                      aria-label={`Chọn đáp án ${LETTERS[position]} là đúng`}
                      onClick={() => choose(position)}
                    >
                      {LETTERS[position]}
                    </button>
                    <input
                      aria-label={`Đáp án ${LETTERS[position]}`}
                      placeholder={`Nhập đáp án ${LETTERS[position]}`}
                      value={option}
                      onChange={event => setOption(position, event.target.value)}
                    />
                    {on && <em>✓ Đúng</em>}
                  </div>
                )
              })}
              {value.options.length < MAX_OPTIONS && (
                <button type="button" className="lpm-qedit-add" onClick={() => patch({ options: [...value.options, ''] })}>
                  + Thêm lựa chọn
                </button>
              )}
            </div>
          )}

          {!isEssay && kind === 'fill' && (
            <div className="lpm-qedit-field">
              <div className="lpm-qedit-label">
                <span>Đáp án</span>
                <small>Học sinh phải nhập đúng như vậy</small>
              </div>
              <input
                className="lpm-qedit-input"
                aria-label="Đáp án chính xác"
                value={value.fillAnswer ?? ''}
                onChange={event => patch({ fillAnswer: event.target.value })}
              />
            </div>
          )}

          {explain ? (
            <div className="lpm-qedit-field">
              <div className="lpm-qedit-label">
                <span>Lời giải</span>
                <small>Không bắt buộc</small>
              </div>
              <textarea aria-label="Lời giải" rows={2} value={value.explanation} onChange={event => patch({ explanation: event.target.value })} />
            </div>
          ) : (
            <button type="button" className="lpm-qedit-add" onClick={() => setExplain(true)}>
              + Lời giải (không bắt buộc)
            </button>
          )}

          <button type="button" className="lpm-qedit-delete" onClick={onDelete}>
            Xóa câu này
          </button>
        </div>
      </div>
      <Footer
        hint="Tab chuyển ô · Ctrl+Enter để lưu"
        aside={{ label: 'Hủy', run: onClose }}
        main={{ label: hasNext ? `Lưu · soạn câu ${index + 2}` : 'Lưu câu hỏi', run: save, tone: 'must', disabled: !valid }}
      />
    </>
  )
}
