import { FileTextOutlined, ReloadOutlined, SaveOutlined, WarningOutlined } from '@ant-design/icons'
import { Button, Modal, Spin, message } from 'antd'
import katex from 'katex'
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStructuredDocxPreview } from '../../hooks/useDocxPreview'
import { DOCX_BLOCKS_LAYER, imageLayerKey, useKeyedAnnotations } from '../../hooks/useKeyedAnnotations'
import { useDocumentZoom } from '../../hooks/useDocumentZoom'
import type { DocxPreviewBlockDto, DocxPreviewInlineDto, DocxPreviewTableCellDto } from '../../types/docxPreview.types'
import { HIGHLIGHT_COLORS, PEN_COLORS, type AnnotationContext, type AnnotationTool, type BlockNoteAnnotation, type ImageAnnotation } from '../../types/submissionAnnotation.types'
import { isImageAnnotation } from '../../utils/annotationGeometry'
import { AnnotationToolbar } from '../annotation/AnnotationToolbar'
import { AnnotatedDocxImage } from './AnnotatedDocxImage'
import 'katex/dist/katex.min.css'
import '../annotation/submission-annotation.css'
import './docx-submission-preview.css'

interface Props {
  open: boolean
  fileName: string
  onClose: () => void
  attachmentId?: string
  attemptId?: string
  context?: Omit<AnnotationContext, 'attachmentId' | 'pageIndex' | 'layerKey'>
}

const createId = () => `annotation-${Date.now()}-${Math.random().toString(36).slice(2)}`

function collectImageHashes(blocks: DocxPreviewBlockDto[]) {
  const hashes: string[] = []
  for (const block of blocks) {
    if (block.image?.sha256) hashes.push(block.image.sha256)
    for (const row of block.rows ?? []) {
      for (const cell of row.cells) {
        if (cell.image?.sha256) hashes.push(cell.image.sha256)
      }
    }
  }
  return [...new Set(hashes)]
}

class BlockErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <p className="docx-submission-preview__block-error">Không hiển thị được đoạn này.</p> : this.props.children
  }
}

function Equation({ latex, display = false }: { latex: string; display?: boolean }) {
  const html = katex.renderToString(latex, {
    throwOnError: false,
    displayMode: display || /\\begin\{/.test(latex),
    output: 'html',
  })
  return <span className={`docx-submission-preview__equation${display ? ' is-display' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />
}

function InlineContent({ inline }: { inline: DocxPreviewInlineDto }) {
  if (inline.type === 'equation' && inline.latex) return <Equation latex={inline.latex} />
  const content = inline.italic ? <i>{inline.text}</i> : inline.text
  return inline.bold ? <strong>{content}</strong> : <span>{content}</span>
}

interface ImageLayerProps {
  tool: AnnotationTool
  penColor: string
  highlightColor: string
  annotations: ImageAnnotation[]
  onChange: (items: ImageAnnotation[]) => void
}

function TableCellView({ cell, header, imageLayer }: { cell: DocxPreviewTableCellDto; header: boolean; imageLayer: ImageLayerProps }) {
  const Tag = header ? 'th' : 'td'
  return <Tag>
    {cell.inlines?.length ? cell.inlines.map((inline, index) => <InlineContent inline={inline} key={index} />) : cell.text}
    {cell.image ? <AnnotatedDocxImage image={cell.image} compact tool={imageLayer.tool} penColor={imageLayer.penColor} highlightColor={imageLayer.highlightColor} annotations={imageLayer.annotations} onChange={imageLayer.onChange} /> : null}
  </Tag>
}

function BlockNotes({ notes, tool, onRemove }: { notes: BlockNoteAnnotation[]; tool: AnnotationTool; onRemove: (id: string) => void }) {
  if (!notes.length) return null
  return <div className="docx-submission-preview__block-notes">
    {notes.map(note => <aside key={note.id} className={tool === 'eraser' ? 'is-erasable' : undefined} onClick={event => { event.stopPropagation(); if (tool === 'eraser') onRemove(note.id) }}>{note.text}</aside>)}
  </div>
}

function NoteableBlock({ tool, notes, onAdd, onRemove, children }: { tool: AnnotationTool; notes: BlockNoteAnnotation[]; onAdd: (text: string) => void; onRemove: (id: string) => void; children: ReactNode }) {
  const [draft, setDraft] = useState<string | null>(null)
  return <div className={`docx-submission-preview__block${tool === 'note' ? ' is-noteable' : ''}`} onClick={() => { if (tool === 'note' && draft === null) setDraft('') }}>
    <BlockNotes notes={notes} tool={tool} onRemove={onRemove} />
    {children}
    {draft !== null && <form className="submission-annotation__note docx-submission-preview__block-form" onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); if (draft.trim()) onAdd(draft.trim()); setDraft(null) }}><textarea autoFocus value={draft} onChange={event => setDraft(event.target.value)} placeholder="Nhập ghi chú cho đoạn này..." /><div className="submission-annotation__note-actions"><button type="submit">Lưu ghi chú</button><button type="button" onClick={event => { event.stopPropagation(); setDraft(null) }}>Hủy</button></div></form>}
  </div>
}

function ErrorState({ detail, onRetry }: { detail?: string; onRetry: () => void }) {
  return <div className="docx-submission-preview__state"><WarningOutlined /><strong>Không thể hiển thị bài DOCX.</strong><p>{detail ?? 'Kiểm tra Backend Development hoặc thử lại.'}</p><button type="button" onClick={onRetry}><ReloadOutlined /> Thử lại</button></div>
}

export function DocxSubmissionPreview({ open, fileName, onClose, attachmentId = 'docx-preview', attemptId, context }: Props) {
  const structured = useStructuredDocxPreview({
    enabled: open,
    assignmentId: context?.assignmentId,
    attemptId: attemptId ?? context?.attemptId,
    questionId: context?.questionId,
    attachmentId,
  })
  const annotationContext = context ?? { assignmentId: 'demo', studentId: 'demo', questionId: 'demo' }
  const imageHashes = useMemo(() => collectImageHashes(structured.data?.blocks ?? []), [structured.data?.blocks])
  const layerKeys = useMemo(() => [...imageHashes.map(imageLayerKey), DOCX_BLOCKS_LAYER], [imageHashes])
  const store = useKeyedAnnotations({ ...annotationContext, attachmentId }, layerKeys)
  const zoom = useDocumentZoom({ open })
  const paperRef = useRef<HTMLDivElement>(null)
  const [tool, setTool] = useState<AnnotationTool>('pan')
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0])
  const [highlightColor, setHighlightColor] = useState<string>(HIGHLIGHT_COLORS[0])
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const warnings = structured.data?.warnings ?? []

  useEffect(() => {
    if (!open) return
    setTool('pan')
  }, [open, attachmentId])

  useEffect(() => {
    const paper = paperRef.current
    if (!paper || !structured.data) return
    const next = { width: Math.max(paper.scrollWidth, 1120), height: Math.max(paper.scrollHeight, 400) }
    zoom.setPaperSize(current => current.width === next.width && current.height === next.height ? current : next)
  }, [structured.data, zoom.setPaperSize])

  const blockNotes = (store.layers[DOCX_BLOCKS_LAYER] ?? []).filter((item): item is BlockNoteAnnotation => item.type === 'block_note')
  const notesByBlock = (index: number) => blockNotes.filter(note => note.blockIndex === index)

  const imageLayer = (sha256: string): ImageLayerProps => ({
    tool,
    penColor,
    highlightColor,
    annotations: (store.layers[imageLayerKey(sha256)] ?? []).filter(isImageAnnotation),
    onChange: items => store.edit(imageLayerKey(sha256), items),
  })

  const addBlockNote = (blockIndex: number, text: string) => {
    store.edit(DOCX_BLOCKS_LAYER, [...blockNotes, { id: createId(), type: 'block_note', blockIndex, text, color: '#4a3910' }])
  }

  const removeBlockNote = (id: string) => {
    store.edit(DOCX_BLOCKS_LAYER, blockNotes.filter(note => note.id !== id))
  }

  const save = async (closeAfter = false) => {
    const ok = await store.save()
    if (!ok) {
      void message.error('Không lưu được ghi chú. Bản nháp vẫn còn trên màn hình.')
      return false
    }
    void message.success('Đã lưu ghi chú trên bài DOCX.')
    if (closeAfter) onClose()
    return true
  }

  const requestClose = () => {
    if (store.hasChanges) setCloseConfirm(true)
    else onClose()
  }

  const renderBlock = (block: DocxPreviewBlockDto, index: number) => {
    if (block.type === 'image' && block.image) {
      const layer = imageLayer(block.image.sha256)
      return <AnnotatedDocxImage image={block.image} tool={layer.tool} penColor={layer.penColor} highlightColor={layer.highlightColor} annotations={layer.annotations} onChange={layer.onChange} />
    }
    if (block.type === 'page_break') return <hr className="docx-submission-preview__page-break" />
    const layer = imageLayer
    const body = block.type === 'paragraph'
      ? <p>{block.inlines?.map((inline, inlineIndex) => <InlineContent inline={inline} key={inlineIndex} />)}</p>
      : block.type === 'table'
        ? <div className="docx-submission-preview__table-scroll"><table><tbody>{block.rows?.map((row, rowIndex) => <tr key={rowIndex}>{row.cells.map((cell, cellIndex) => <TableCellView cell={cell} header={rowIndex === 0} key={cellIndex} imageLayer={cell.image ? layer(cell.image.sha256) : { tool, penColor, highlightColor, annotations: [], onChange: () => undefined }} />)}</tr>)}</tbody></table></div>
        : block.type === 'equation' && block.latex
          ? <Equation latex={block.latex} display />
          : null
    if (!body) return null
    return <NoteableBlock tool={tool} notes={notesByBlock(index)} onAdd={text => addBlockNote(index, text)} onRemove={removeBlockNote}>{body}</NoteableBlock>
  }

  return <>
    <Modal open={open} onCancel={requestClose} footer={null} closable={false} centered={false} width="calc(100% - 48px)" rootClassName="docx-submission-preview-modal" styles={{ wrapper: { height: '100%' }, container: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }, body: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden', padding: 0, flex: 1 } }}>
      <section className="docx-submission-preview">
        <header><div><FileTextOutlined /><div><h2>{fileName}</h2><p>Xem bài nộp DOCX qua OpenXML — vẽ trên ảnh, ghi chú trên đoạn văn / bảng / công thức.</p></div></div><div className="docx-submission-preview__header-actions"><Button type="primary" icon={<SaveOutlined />} onClick={() => { void save() }}>Lưu</Button><button type="button" onClick={requestClose}>Đóng</button></div></header>
        {structured.data && <div className="docx-submission-preview__stats"><span>{structured.data.stats.paragraphs} đoạn</span><span>{structured.data.stats.tables} bảng · {structured.data.stats.tableDataRows} dòng</span><span>{structured.data.stats.equations} công thức</span><span>{structured.data.stats.images} ảnh</span><span>{structured.data.stats.processingMilliseconds} ms</span></div>}
        {warnings.length > 0 && <div className="docx-submission-preview__warnings"><WarningOutlined /> {warnings.slice(0, 3).join(' · ')}</div>}
        <AnnotationToolbar
          tool={tool}
          onToolChange={setTool}
          penColor={penColor}
          highlightColor={highlightColor}
          onPenColorChange={setPenColor}
          onHighlightColorChange={setHighlightColor}
          canUndo={store.canUndo}
          canRedo={store.canRedo}
          onUndo={store.undo}
          onRedo={store.redo}
          zoomPercent={zoom.zoomPercent}
          canZoomOut={zoom.canZoomOut}
          canZoomIn={zoom.canZoomIn}
          onZoomOut={() => zoom.adjustZoom(-25)}
          onZoomIn={() => zoom.adjustZoom(25)}
          viewMode={zoom.mode}
          onViewMode={zoom.setMode}
          clearLabel="Xóa ghi chú tài liệu"
          canClear={store.hasAny}
          onClear={() => setClearConfirm(true)}
        />
        <div
          className="docx-submission-preview__stage"
          ref={zoom.stageRef}
          onPointerDown={event => {
            if (tool !== 'pan' || event.button !== 0) return
            if ((event.target as HTMLElement).closest('.submission-annotation__canvas, .submission-annotation__note, .docx-submission-preview__block-form')) return
            const stage = event.currentTarget
            pan.current = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop }
            stage.setPointerCapture(event.pointerId)
          }}
          onPointerMove={event => {
            if (!pan.current) return
            event.currentTarget.scrollLeft = pan.current.left - (event.clientX - pan.current.x)
            event.currentTarget.scrollTop = pan.current.top - (event.clientY - pan.current.y)
          }}
          onPointerUp={() => { pan.current = null }}
          onPointerCancel={() => { pan.current = null }}
        >
          {structured.isLoading && <div className="docx-submission-preview__state"><Spin /><p>Đang xử lý DOCX…</p></div>}
          {structured.isError && <ErrorState onRetry={() => { void structured.refetch() }} />}
          {!structured.isLoading && !structured.isError && <div className="docx-submission-preview__paper-slot" style={{ width: zoom.paper.width * zoom.scale, height: zoom.paper.height * zoom.scale }}>
            <div ref={paperRef} className="docx-submission-preview__structured" style={{ transform: `scale(${zoom.scale})`, width: zoom.paper.width }}>
              {structured.data?.blocks.map((block, index) => <BlockErrorBoundary key={index}>{renderBlock(block, index)}</BlockErrorBoundary>)}
            </div>
          </div>}
        </div>
      </section>
    </Modal>
    <Modal centered open={clearConfirm} title="Xóa toàn bộ ghi chú trên tài liệu này?" okText="Xóa ghi chú" cancelText="Hủy" okButtonProps={{ danger: true }} onOk={() => { store.clearAll(); setClearConfirm(false) }} onCancel={() => setClearConfirm(false)}>Nét vẽ trên ảnh và ghi chú theo đoạn sẽ bị xóa sau khi bạn lưu.</Modal>
    <Modal centered open={closeConfirm} title="Lưu thay đổi trước khi đóng?" footer={<div className="submission-annotation__confirm-actions"><Button onClick={() => setCloseConfirm(false)}>Tiếp tục chỉnh sửa</Button><Button danger onClick={() => { store.discard(); setCloseConfirm(false); onClose() }}>Không lưu</Button><Button type="primary" onClick={() => { void save(true).then((ok) => { if (ok) setCloseConfirm(false) }) }}>Lưu và đóng</Button></div>} onCancel={() => setCloseConfirm(false)}>Bạn có muốn lưu ghi chú trước khi đóng?</Modal>
  </>
}
