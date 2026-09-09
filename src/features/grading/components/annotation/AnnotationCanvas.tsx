import { useRef, useState } from 'react'
import type { AnnotationTool, SubmissionAnnotation } from '../../types/submissionAnnotation.types'
import { EraserIcon } from './EraserIcon'

interface Props {
  tool: AnnotationTool
  annotations: SubmissionAnnotation[]
  width: number
  height: number
  onChange: (items: SubmissionAnnotation[]) => void
  children: React.ReactNode
}

const createId = () => `annotation-${Date.now()}-${Math.random().toString(36).slice(2)}`

export function AnnotationCanvas({ tool, annotations, width, height, onChange, children }: Props) {
  const element = useRef<HTMLDivElement>(null)
  const activeStroke = useRef<Array<{ x: number; y: number }> | null>(null)
  const activePan = useRef<{ stage: HTMLElement; x: number; y: number; left: number; top: number } | null>(null)
  const [drawing, setDrawing] = useState<Array<{ x: number; y: number }>>([])
  const [note, setNote] = useState<{ x: number; y: number; text: string } | null>(null)
  const [eraserCursor, setEraserCursor] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })

  const relativePoint = (event: React.PointerEvent) => {
    const box = element.current!.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    }
  }

  const updateEraserCursor = (event: React.PointerEvent) => {
    if (tool !== 'eraser' || !element.current) return
    const box = element.current.getBoundingClientRect()
    setEraserCursor({ x: event.clientX - box.left, y: event.clientY - box.top, visible: true })
  }

  const finishPointerAction = () => {
    const points = activeStroke.current
    if (points && points.length > 1) {
      onChange([...annotations, {
        id: createId(),
        type: 'stroke',
        tool: tool === 'highlight' ? 'highlight' : 'pen',
        color: tool === 'highlight' ? '#f4c430' : '#e34d42',
        width: tool === 'highlight' ? 0.025 : 0.0045,
        points,
      }])
    }
    activeStroke.current = null
    activePan.current = null
    setDrawing([])
  }

  const deleteAnnotation = (annotationId: string) => {
    if (tool === 'eraser') onChange(annotations.filter(annotation => annotation.id !== annotationId))
  }

  const cursorClass = tool === 'pen' ? 'is-pen' : tool === 'highlight' ? 'is-highlight' : tool === 'note' ? 'is-note' : tool === 'eraser' ? 'is-eraser' : 'is-pan'

  return <div
    className={`submission-annotation__canvas ${cursorClass}`}
    ref={element}
    style={{ width, height }}
    onDragStart={event => event.preventDefault()}
    onPointerEnter={updateEraserCursor}
    onPointerLeave={() => setEraserCursor(current => ({ ...current, visible: false }))}
    onPointerDown={event => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('.submission-annotation__note')) return
      if (tool === 'pan') {
        const stage = event.currentTarget.closest('.submission-annotation__stage')
        if (stage instanceof HTMLElement) {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          activePan.current = { stage, x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop }
        }
        return
      }
      if (tool === 'note') {
        setNote({ ...relativePoint(event), text: '' })
        return
      }
      if (tool === 'pen' || tool === 'highlight') {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        activeStroke.current = [relativePoint(event)]
        setDrawing(activeStroke.current)
      }
    }}
    onPointerMove={event => {
      updateEraserCursor(event)
      if (activePan.current) {
        const { stage, x, y, left, top } = activePan.current
        stage.scrollLeft = left - (event.clientX - x)
        stage.scrollTop = top - (event.clientY - y)
        return
      }
      if (!activeStroke.current) return
      const next = [...activeStroke.current, relativePoint(event)]
      activeStroke.current = next
      setDrawing(next)
    }}
    onPointerUp={finishPointerAction}
    onPointerCancel={finishPointerAction}
    onLostPointerCapture={finishPointerAction}
  >
    {children}
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Lớp ghi chú">
      {[...annotations, ...(drawing.length ? [{ id: 'draft', type: 'stroke' as const, tool: tool === 'highlight' ? 'highlight' as const : 'pen' as const, color: tool === 'highlight' ? '#f4c430' : '#e34d42', width: tool === 'highlight' ? 0.025 : 0.0045, points: drawing }] : [])].map(item => item.type === 'stroke'
        ? <polyline key={item.id} points={item.points.map(point => `${point.x * 1000},${point.y * 1000}`).join(' ')} fill="none" stroke={item.color} strokeWidth={item.width * 1000} strokeLinecap="round" strokeLinejoin="round" opacity={item.tool === 'highlight' ? 0.42 : 1} onClick={() => deleteAnnotation(item.id)} />
        : <g key={item.id} transform={`translate(${item.x * 1000} ${item.y * 1000})`} onClick={() => deleteAnnotation(item.id)}><rect width="220" height="78" rx="8" fill="#fff4a8" stroke="#d7ae26"/><text x="12" y="28" fill="#4a3910" fontSize="20">{item.text}</text></g>)}
    </svg>
    {tool === 'eraser' && eraserCursor.visible && <span className="submission-annotation__eraser-cursor" style={{ left: eraserCursor.x, top: eraserCursor.y }} aria-hidden="true"><EraserIcon /></span>}
    {note && <form className="submission-annotation__note" style={{ left: `${note.x * 100}%`, top: `${note.y * 100}%` }} onPointerDown={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); if (note.text.trim()) onChange([...annotations, { id: createId(), type: 'note', x: note.x, y: note.y, text: note.text, color: '#4a3910' }]); setNote(null) }}><textarea autoFocus value={note.text} onChange={event => setNote({ ...note, text: event.target.value })} placeholder="Nhập ghi chú cho bài làm..."/><div className="submission-annotation__note-actions"><button type="submit">Lưu ghi chú</button><button type="button" onClick={event => { event.stopPropagation(); setNote(null) }}>Hủy</button></div></form>}
  </div>
}
