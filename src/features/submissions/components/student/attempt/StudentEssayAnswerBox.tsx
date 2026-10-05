import type { StudentAttachmentOcrResult } from '@/features/submissions/types/studentAttemptApi.types'
import type { AssignmentQuestionPlayerFile } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { useRef } from 'react'
import './student-essay-answer.css'

interface StudentEssayAnswerBoxProps {
  value: string
  onChange?: (value: string) => void
  readOnly?: boolean
  placeholder?: string
  files?: AssignmentQuestionPlayerFile[]
  onOcr?: (attachmentId: string) => Promise<StudentAttachmentOcrResult>
  onApplyOcr?: (text: string) => Promise<void>
}

export function StudentEssayAnswerBox({ value, onChange, readOnly=false,
  placeholder='Nhập câu trả lời của bạn hoặc gõ công thức LaTeX...',
}: StudentEssayAnswerBoxProps) {
  const textarea=useRef<HTMLTextAreaElement>(null)
  return <div className="student-essay-answer-box">
    {!readOnly&&<div className="student-essay-math-toolbar" role="toolbar" aria-label="Ký hiệu toán học nhanh">
      {[
        ['√x', '\\sqrt{x}'], ['x²', 'x^2'], ['Δ', '\\Delta'], ['≥', '\\ge '],
        ['≤', '\\le '], ['±', '\\pm '], ['a/b', '\\frac{a}{b}'], ['u⃗', '\\vec{u}'], ['π', '\\pi'],
      ].map(([label, symbol]) => <button key={label} type="button" className="btn-math-symbol"
        onClick={() => {
          const start=textarea.current?.selectionStart??value.length
          const end=textarea.current?.selectionEnd??start
          onChange?.(value.slice(0, start)+symbol+value.slice(end))
          requestAnimationFrame(() => { textarea.current?.focus(); textarea.current?.setSelectionRange(start+symbol.length, start+symbol.length) })
        }}>{label}</button>)}
    </div>}
    <textarea ref={textarea} aria-label="Câu trả lời tự luận" className="assignment-question-player__essay-answer student-essay-textarea"
      value={value} placeholder={placeholder} disabled={readOnly}
      onChange={event => onChange?.(event.target.value)} />
    {value.trim()&&<AssignmentRichContent content={value} />}
  </div>
}
