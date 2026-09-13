import {
  BorderOutlined,
  DeleteOutlined,
  DragOutlined,
  EditOutlined,
  ExpandOutlined,
  HighlightOutlined,
  MessageOutlined,
  MinusOutlined,
  RedoOutlined,
  UndoOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from '@ant-design/icons'
import type { ReactNode } from 'react'
import type { AnnotationTool, SubmissionViewMode } from '../../types/submissionAnnotation.types'
import { HIGHLIGHT_COLORS, PEN_COLORS } from '../../types/submissionAnnotation.types'
import { EraserIcon } from './EraserIcon'

interface Props {
  tool: AnnotationTool
  onToolChange: (tool: AnnotationTool) => void
  penColor: string
  highlightColor: string
  onPenColorChange: (color: string) => void
  onHighlightColorChange: (color: string) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  zoomPercent: number
  canZoomOut: boolean
  canZoomIn: boolean
  onZoomOut: () => void
  onZoomIn: () => void
  viewMode: SubmissionViewMode
  onViewMode: (mode: Exclude<SubmissionViewMode, 'custom'>) => void
  clearLabel?: string
  canClear?: boolean
  onClear?: () => void
}

const DRAW_TOOLS: Array<{ key: AnnotationTool; label: string; icon: ReactNode }> = [
  { key: 'pan', label: 'Di chuyển', icon: <DragOutlined /> },
  { key: 'pen', label: 'Viết', icon: <EditOutlined /> },
  { key: 'line', label: 'Đường thẳng', icon: <MinusOutlined /> },
  { key: 'rect', label: 'Vuông', icon: <BorderOutlined /> },
  { key: 'ellipse', label: 'Tròn', icon: <span className="submission-annotation__ellipse-icon" aria-hidden="true" /> },
  { key: 'highlight', label: 'Highlight', icon: <HighlightOutlined /> },
  { key: 'note', label: 'Ghi chú', icon: <MessageOutlined /> },
  { key: 'eraser', label: 'Tẩy', icon: <EraserIcon /> },
]

export function AnnotationToolbar({
  tool,
  onToolChange,
  penColor,
  highlightColor,
  onPenColorChange,
  onHighlightColorChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoomPercent,
  canZoomOut,
  canZoomIn,
  onZoomOut,
  onZoomIn,
  viewMode,
  onViewMode,
  clearLabel = 'Xóa ghi chú trang',
  canClear = false,
  onClear,
}: Props) {
  const showPenColors = tool === 'pen' || tool === 'line' || tool === 'rect' || tool === 'ellipse'
  const showHighlightColors = tool === 'highlight'

  return <div className="submission-annotation__tools">
    {DRAW_TOOLS.map(item => <button key={item.key} type="button" className={tool === item.key ? 'is-active' : ''} aria-label={item.label} onClick={() => onToolChange(item.key)}>{item.icon}{item.label}</button>)}
    {(showPenColors || showHighlightColors) && <span className="submission-annotation__swatches" role="group" aria-label={showPenColors ? 'Màu bút' : 'Màu highlight'}>
      {(showPenColors ? PEN_COLORS : HIGHLIGHT_COLORS).map(color => <button key={color} type="button" className={`submission-annotation__swatch${(showPenColors ? penColor : highlightColor) === color ? ' is-active' : ''}`} style={{ background: color }} aria-label={color} onClick={() => showPenColors ? onPenColorChange(color) : onHighlightColorChange(color)} />)}
    </span>}
    <span className="submission-annotation__divider" />
        <button type="button" disabled={!canUndo} aria-label="Hoàn tác" onClick={onUndo}><UndoOutlined />Hoàn tác</button>
        <button type="button" disabled={!canRedo} aria-label="Làm lại" onClick={onRedo}><RedoOutlined />Làm lại</button>
    <span className="submission-annotation__divider" />
    <button type="button" disabled={!canZoomOut} onClick={onZoomOut} aria-label="Thu nhỏ"><ZoomOutOutlined /></button>
    <b>{zoomPercent}%</b>
    <button type="button" disabled={!canZoomIn} onClick={onZoomIn} aria-label="Phóng to"><ZoomInOutlined /></button>
    <button type="button" className={viewMode === 'fit-page' ? 'is-active' : ''} onClick={() => onViewMode('fit-page')}><ExpandOutlined />Vừa khung</button>
    <button type="button" className={viewMode === 'fit-width' ? 'is-active' : ''} onClick={() => onViewMode('fit-width')}>Vừa chiều rộng</button>
    <button type="button" className={viewMode === 'actual' ? 'is-active' : ''} onClick={() => onViewMode('actual')}>100%</button>
    {onClear && <>
      <span className="submission-annotation__tools-spacer" />
      <button type="button" className="submission-annotation__clear-page" disabled={!canClear} onClick={onClear}><DeleteOutlined />{clearLabel}</button>
    </>}
  </div>
}
