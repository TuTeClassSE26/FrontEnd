import { useState } from 'react'
import { EditOutlined, ThunderboltOutlined } from '@ant-design/icons'
import type { Question, Task } from '../types/learningPath.types'
import { haveQuestions, missingQuestions } from '../utils/planMetrics'

interface Props {
  task: Task
  onGenerate: () => void
  onEdit: (index: number) => void
}

const PREVIEW = 5
const levelTone = (level: Question['level']) =>
  level === 'Nhận biết' ? 'know' : level === 'Thông hiểu' ? 'understand' : level === 'Vận dụng' ? 'apply' : 'advanced'
const sourceTone = (source: Question['source']) => (source === 'Kho đề' ? 'bank' : source === 'AI tạo' ? 'ai' : 'teacher')

function sourceSummary(questions: Question[]) {
  const sources = [...new Set(questions.map(item => item.source))]
  if (sources.length === 1 && sources[0] === 'Kho đề') return 'từ kho đề'
  if (sources.length === 1 && sources[0] === 'AI tạo') return 'do AI tạo'
  return 'từ nhiều nguồn'
}

/** The questions of one task, shown inline under its row so the teacher can scan and open any of them. */
export function LearningPathTaskQuestions({ task, onGenerate, onEdit }: Props) {
  const [all, setAll] = useState(false)
  const questions = task.questions ?? []
  const missing = missingQuestions(task)
  const shown = all ? questions : questions.slice(0, PREVIEW)
  return (
    <div className="lp-bp-questions" aria-label={`Câu hỏi của ${task.title}`}>
      <div className="lp-bp-questions-head">
        <span>
          {haveQuestions(task)} câu {sourceSummary(questions)}
          {missing > 0 && (
            <>
              {' '}
              · <strong>thiếu {missing}</strong>
            </>
          )}
        </span>
        {missing > 0 && (
          <button type="button" className="lp-bp-btn is-ai" onClick={onGenerate}>
            <ThunderboltOutlined aria-hidden="true" />
            AI tạo {missing} câu
          </button>
        )}
      </div>
      {questions.length === 0 ? (
        <p className="lp-bp-empty-line">Nhiệm vụ chưa có câu hỏi nào.</p>
      ) : (
        <ol>
          {shown.map((question, index) => (
            <li key={question.id}>
              <button
                type="button"
                className="lp-bp-question"
                aria-label={`Sửa câu ${index + 1}: ${question.text}`}
                onClick={() => onEdit(index)}
              >
                <b>{index + 1}</b>
                <span className="lp-bp-question-text">{question.text}</span>
                <span className={`lp-bp-tag is-${levelTone(question.level)}`}>{question.level}</span>
                <span className={`lp-bp-tag is-${sourceTone(question.source)}`}>{question.source}</span>
                <EditOutlined aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      )}
      {questions.length > PREVIEW && (
        <button type="button" className="lp-bp-more" onClick={() => setAll(current => !current)}>
          {all ? 'Thu gọn' : `+ ${questions.length - PREVIEW} câu khác`}
        </button>
      )}
    </div>
  )
}
