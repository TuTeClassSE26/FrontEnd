import { useRef, useState } from 'react'
import type { AnnotationTool, ImageAnnotation, ShapeAnnotation, StrokeAnnotation } from '../../types/submissionAnnotation.types'
import { findErasableAnnotation, isImageAnnotation } from '../../utils/annotationGeometry'
import { EraserIcon } from './EraserIcon'

interface Props {
  tool: AnnotationTool
  annotations: ImageAnnotation[]
  width: number
  height: number
  penColor: string
  highlightColor: string
  onChange: (items: ImageAnnotation[]) => void
  children: React.ReactNode
  stageSelector?: string
}

const createId = () => `annotation-${Date.now()}-${Math.random().toString(36).slice(2)}`

const SHAPE_TOOLS = new Set<AnnotationTool>(['line', 'rect', 'ellipse'])

function strokeStyle(tool: 'pen' | 'highlight', penColor: string, highlightColor: string): Pick<StrokeAnnotation, 'tool' | 'color' | 'width'> {
  return tool === 'highlight'
    ? { tool: 'highlight', color: highlightColor, width: 0.025 }
    : { tool: 'pen', color: penColor, width: 0.0045 }
}

export function AnnotationCanvas({ tool, annotations, width, height, penColor, highlightColor, onChange, children, stageSelector = '.submission-annotation__stage, .docx-submission-preview__stage' }: Props) {
  const element = useRef<HTMLDivElement>(null)
  const activeStroke = useRef<Array<{ x: number; y: number }> | null>(null)
  const activeShape = useRef<ShapeAnnotation | null>(null)
  const erasedIds = useRef(new Set<string>())
  const activePan = useRef<{ stage: HTMLElement; x: number; y: number; left: number; top: number } | null>(null)
  const [drawing, setDrawing] = useState<Array<{ x: number; y: number }>>([])
  const [draftShape, setDraftShape] = useState<ShapeAnnotation | null>(null)
  const [note, setNote] = useState<{ x: number; y: number; text: string } | null>(null)
  const [eraserCursor, setEraserCursor] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })

  const relativePoint = (event: React.PointerEvent) => {
    const box = element.current!.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    }
  }

  const eraseAt = (event: React.PointerEvent) => {
    const hit = findErasableAnnotation(annotations.filter(item => !erasedIds.current.has(item.id)), relativePoint(event), { width, height })
    if (!hit) return
    erasedIds.current.add(hit.id)
    onChange(annotations.filter(item => item.id !== hit.id && !erasedIds.current.has(item.id)))
  }

  const updateEraserCursor = (event: React.PointerEvent) => {
    if (tool !== 'eraser' || !element.current) return
    const box = element.current.getBoundingClientRect()
    setEraserCursor({ x: event.clientX - box.left, y: event.clientY - box.top, visible: true })
  }

  const finishPointerAction = () => {
    const points = activeStroke.current
    if (points && points.length > 1) {
      onChange([...annotations, { id: createId(), type: 'stroke', points, ...strokeStyle(tool === 'highlight' ? 'highlight' : 'pen', penColor, highlightColor) }])
    }
    const shape = activeShape.current
    if (shape && (Math.abs(shape.x2 - shape.x1) > 0.004 || Math.abs(shape.y2 - shape.y1) > 0.004)) {
      onChange([...annotations, { ...shape, id: createId() }])
    }
    activeStroke.current = null
    activeShape.current = null
    activePan.current = null
    erasedIds.current = new Set()
    setDrawing([])
    setDraftShape(null)
  }

  const cursorClass = tool === 'pen' || SHAPE_TOOLS.has(tool) ? 'is-pen' : tool === 'highlight' ? 'is-highlight' : tool === 'note' ? 'is-note' : tool === 'eraser' ? 'is-eraser' : 'is-pan'
  const visible = [...annotations, ...(drawing.length ? [{ id: 'draft', type: 'stroke' as const, points: drawing, ...strokeStyle(tool === 'highlight' ? 'highlight' : 'pen', penColor, highlightColor) }] : []), ...(draftShape ? [draftShape] : [])]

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
        const stage = event.currentTarget.closest(stageSelector)
        if (stage instanceof HTMLElement) {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          activePan.current = { stage, x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop }
        }
        return
      }
      if (tool === 'eraser') {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        erasedIds.current = new Set()
        eraseAt(event)
        return
      }
      if (tool === 'note') {
        event.preventDefault()
        event.stopPropagation()
        setNote({ ...relativePoint(event), text: '' })
        return
      }
      if (tool === 'pen' || tool === 'highlight') {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        activeStroke.current = [relativePoint(event)]
        setDrawing(activeStroke.current)
        return
      }
      if (SHAPE_TOOLS.has(tool)) {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        const point = relativePoint(event)
        const next: ShapeAnnotation = { id: 'draft-shape', type: 'shape', shape: tool as ShapeAnnotation['shape'], x1: point.x, y1: point.y, x2: point.x, y2: point.y, color: penColor, width: 0.0045 }
        activeShape.current = next
        setDraftShape(next)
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
      if (tool === 'eraser' && event.buttons === 1 && erasedIds.current) eraseAt(event)
      if (activeStroke.current) {
        const next = [...activeStroke.current, relativePoint(event)]
        activeStroke.current = next
        setDrawing(next)
        return
      }
      if (activeShape.current) {
        const point = relativePoint(event)
        const next = { ...activeShape.current, x2: point.x, y2: point.y }
        activeShape.current = next
        setDraftShape(next)
      }
    }}
    onPointerUp={event => {
      if ((event.target as HTMLElement).closest('.submission-annotation__note')) return
      finishPointerAction()
    }}
    onPointerCancel={finishPointerAction}
    onLostPointerCapture={finishPointerAction}
  >
    {children}
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Lớp ghi chú">
      {visible.map(item => {
        if (!isImageAnnotation(item)) return null
        if (item.type === 'stroke') {
          return <polyline key={item.id} points={item.points.map(point => `${point.x * 1000},${point.y * 1000}`).join(' ')} fill="none" stroke={item.color} strokeWidth={item.width * 1000} strokeLinecap="round" strokeLinejoin="round" opacity={item.tool === 'highlight' ? 0.42 : 1} />
        }
        if (item.type === 'shape') {
          const left = Math.min(item.x1, item.x2) * 1000
          const top = Math.min(item.y1, item.y2) * 1000
          const shapeWidth = Math.abs(item.x2 - item.x1) * 1000
          const shapeHeight = Math.abs(item.y2 - item.y1) * 1000
          if (item.shape === 'line') return <line key={item.id} x1={item.x1 * 1000} y1={item.y1 * 1000} x2={item.x2 * 1000} y2={item.y2 * 1000} stroke={item.color} strokeWidth={item.width * 1000} strokeLinecap="round" />
          if (item.shape === 'rect') return <rect key={item.id} x={left} y={top} width={shapeWidth} height={shapeHeight} fill="none" stroke={item.color} strokeWidth={item.width * 1000} />
          return <ellipse key={item.id} cx={left + shapeWidth / 2} cy={top + shapeHeight / 2} rx={shapeWidth / 2} ry={shapeHeight / 2} fill="none" stroke={item.color} strokeWidth={item.width * 1000} />
        }
        return <g key={item.id} transform={`translate(${item.x * 1000} ${item.y * 1000})`}><rect width="220" height="78" rx="8" fill="#fff4a8" stroke="#d7ae26"/><text x="12" y="28" fill="#4a3910" fontSize="20">{item.text}</text></g>
      })}
    </svg>
    {tool === 'eraser' && eraserCursor.visible && <span className="submission-annotation__eraser-cursor" style={{ left: eraserCursor.x, top: eraserCursor.y }} aria-hidden="true"><EraserIcon /></span>}
    {note && <form className="submission-annotation__note" style={{ left: `${note.x * 100}%`, top: `${note.y * 100}%` }} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()} onPointerCancel={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); if (note.text.trim()) onChange([...annotations, { id: createId(), type: 'note', x: note.x, y: note.y, text: note.text, color: '#4a3910' }]); setNote(null) }}><textarea autoFocus value={note.text} onChange={event => setNote({ ...note, text: event.target.value })} placeholder="Nhập ghi chú cho bài làm..."/><div className="submission-annotation__note-actions"><button type="submit">Lưu ghi chú</button><button type="button" onClick={event => { event.stopPropagation(); setNote(null) }}>Hủy</button></div></form>}
  </div>
}
