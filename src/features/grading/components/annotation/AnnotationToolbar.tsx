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
import type { AnnotationTool, SubmissionPageLayout, SubmissionViewMode } from '../../types/submissionAnnotation.types'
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
  pageLayout?: SubmissionPageLayout
  onPageLayout?: (layout: SubmissionPageLayout) => void
  showPageLayout?: boolean
  clearLabel?: string
  canClear?: boolean
  onClear?: () => void
  readOnly?: boolean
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
  pageLayout = 'single',
  onPageLayout,
  showPageLayout = false,
  clearLabel = 'Xóa ghi chú tài liệu',
  canClear = false,
  onClear,
  readOnly = false,
}: Props) {
  const showPenColors = !readOnly && (tool === 'pen' || tool === 'line' || tool === 'rect' || tool === 'ellipse')
  const showHighlightColors = !readOnly && tool === 'highlight'
  const tools = readOnly ? [] : DRAW_TOOLS

  return <div className="submission-annotation__tools">
    {tools.map(item => <button key={item.key} type="button" className={tool === item.key ? 'is-active' : ''} title={item.label} aria-label={item.label} onClick={() => onToolChange(item.key)}>{item.icon}</button>)}
    {(showPenColors || showHighlightColors) && <span className="submission-annotation__swatches" role="group" aria-label={showPenColors ? 'Màu bút' : 'Màu highlight'}>
      {(showPenColors ? PEN_COLORS : HIGHLIGHT_COLORS).map(color => <button key={color} type="button" className={`submission-annotation__swatch${(showPenColors ? penColor : highlightColor) === color ? ' is-active' : ''}`} style={{ background: color }} title={color} aria-label={color} onClick={() => showPenColors ? onPenColorChange(color) : onHighlightColorChange(color)} />)}
    </span>}
    {!readOnly && <>
      <span className="submission-annotation__divider" />
      <button type="button" disabled={!canUndo} title="Hoàn tác" aria-label="Hoàn tác" onClick={onUndo}><UndoOutlined /></button>
      <button type="button" disabled={!canRedo} title="Làm lại" aria-label="Làm lại" onClick={onRedo}><RedoOutlined /></button>
    </>}
    <span className="submission-annotation__divider" />
    <button type="button" disabled={!canZoomOut} onClick={onZoomOut} title="Thu nhỏ" aria-label="Thu nhỏ"><ZoomOutOutlined /></button>
    <b title="Mức zoom">{zoomPercent}%</b>
    <button type="button" disabled={!canZoomIn} onClick={onZoomIn} title="Phóng to" aria-label="Phóng to"><ZoomInOutlined /></button>
    {showPageLayout && onPageLayout ? <>
      <span className="submission-annotation__divider" />
      <button type="button" className={pageLayout === 'single' ? 'is-active' : ''} title="1 trang" aria-label="1 trang" onClick={() => onPageLayout('single')}>1 trang</button>
      <button type="button" className={pageLayout === 'facing' ? 'is-active' : ''} title="2 trang" aria-label="2 trang" onClick={() => onPageLayout('facing')}>2 trang</button>
    </> : null}
    <button type="button" className={viewMode === 'fit-page' ? 'is-active' : ''} title="Vừa khung" aria-label="Vừa khung" onClick={() => onViewMode('fit-page')}><ExpandOutlined />Khung</button>
    <button type="button" className={viewMode === 'fit-width' ? 'is-active' : ''} title="Vừa chiều rộng" aria-label="Vừa chiều rộng" onClick={() => onViewMode('fit-width')}>Rộng</button>
    <button type="button" className={viewMode === 'actual' ? 'is-active' : ''} title="Kích thước thật 100%" aria-label="100%" onClick={() => onViewMode('actual')}>100%</button>
    {!readOnly && onClear && <button type="button" className="submission-annotation__clear-page" disabled={!canClear} title={clearLabel} aria-label={clearLabel} onClick={onClear}><DeleteOutlined /></button>}
  </div>
}
