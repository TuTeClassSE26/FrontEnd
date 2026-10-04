import type { StudentAttachmentOcrResult } from '@/features/submissions/types/studentAttemptApi.types'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type { AssignmentQuestionPlayerFile } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { Button, message } from 'antd'
import { useEffect, useRef, useState } from 'react'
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
  files=[], onOcr, onApplyOcr,
}: StudentEssayAnswerBoxProps) {
  const [result, setResult]=useState<{ attachmentId: string; text: string }|null>(null)
  const [busy, setBusy]=useState(false)
  const request=useRef(0)
  const mounted=useRef(true)
  const textarea=useRef<HTMLTextAreaElement>(null)
  const currentFiles=useRef(files)
  currentFiles.current=files
  useEffect(() => {
    mounted.current=true
    return () => { mounted.current=false; request.current++ }
  }, [])
  useEffect(() => {
    if(result&&!files.some(file => file.attachmentId===result.attachmentId)) {
      request.current++
      setResult(null)
      setBusy(false)
    }
  }, [files, result])

  const recognize=async (attachmentId: string) => {
    if(!onOcr||busy||readOnly) return
    const token=++request.current
    setResult(null)
    setBusy(true)
    try {
      const data=await onOcr(attachmentId)
      if(!mounted.current||token!==request.current) return
      if(!currentFiles.current.some(file => file.attachmentId===attachmentId)) return
      if(typeof data?.extractedText!=='string'||!data.extractedText.trim()) {
        throw new Error('OCR không nhận diện được nội dung. Vui lòng thử lại.')
      }
      // Raw extracted text is authoritative; do not append duplicate/undefined formulas.
      setResult({ attachmentId, text: data.extractedText })
    } catch(error) {
      if(mounted.current&&token===request.current) message.error(getApiErrorMessage(error, 'Không nhận diện được ảnh. Vui lòng thử lại.'))
    } finally {
      if(mounted.current&&token===request.current) setBusy(false)
    }
  }
  const apply=async () => {
    if(!result||!onApplyOcr||busy||readOnly) return
    setBusy(true)
    try {
      await onApplyOcr(result.text)
      if(mounted.current) { setResult(null); message.success('Đã lưu nội dung OCR vào bài làm.') }
    } catch(error) {
      if(mounted.current) message.error(getApiErrorMessage(error, 'Chưa lưu được nội dung OCR. Vui lòng thử lại.'))
    } finally {
      if(mounted.current) setBusy(false)
    }
  }
  return <div className="student-essay-answer-box">
    {!readOnly&&<div className="student-essay-math-toolbar" role="toolbar" aria-label="Ký hiệu toán học nhanh">
      {[
        ['√x', '\\sqrt{x}'], ['x²', 'x^2'], ['Δ', '\\Delta'], ['≥', '\\ge '],
        ['≤', '\\le '], ['±', '\\pm '], ['a/b', '\\frac{a}{b}'], ['u⃗', '\\vec{u}'], ['π', '\\pi'],
      ].map(([label, symbol]) => <button key={label} type="button" className="btn-math-symbol" disabled={busy}
        onClick={() => {
          const start=textarea.current?.selectionStart??value.length
          const end=textarea.current?.selectionEnd??start
          onChange?.(value.slice(0, start)+symbol+value.slice(end))
          requestAnimationFrame(() => { textarea.current?.focus(); textarea.current?.setSelectionRange(start+symbol.length, start+symbol.length) })
        }}>{label}</button>)}
    </div>}
    <textarea ref={textarea} aria-label="Câu trả lời tự luận" className="assignment-question-player__essay-answer student-essay-textarea"
      value={value} placeholder={placeholder} disabled={readOnly||busy}
      onChange={event => onChange?.(event.target.value)} />
    {value.trim()&&<AssignmentRichContent content={value} />}
    {!readOnly&&onOcr&&files.filter(file => file.contentType.startsWith('image/')).map(file =>
      <Button key={file.attachmentId} disabled={busy} onClick={() => void recognize(file.attachmentId)}>
        OCR {file.originalName}
      </Button>)}
    {busy&&<p role="status">Đang nhận diện hoặc lưu nội dung…</p>}
    {result&&<section aria-label="Bản nhận diện OCR">
      <p>Nội dung OCR đang xem trước, chưa được lưu vào câu trả lời. Kiểm tra trước khi chèn.</p>
      <AssignmentRichContent content={result.text} />
      <Button disabled={readOnly||busy||!onApplyOcr} onClick={() => void apply()}>Chèn và lưu nội dung OCR</Button>
    </section>}
  </div>
}
