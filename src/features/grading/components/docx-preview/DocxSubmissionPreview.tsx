import { LeftOutlined, ReloadOutlined, RightOutlined, SaveOutlined, WarningOutlined } from '@ant-design/icons'
import { Button, InputNumber, Modal, Spin, message } from 'antd'
import { useQuery } from '@tanstack/react-query'
import katex from 'katex'
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStructuredDocxPreview } from '../../hooks/useDocxPreview'
import { attachmentFileErrorMessage, reviewLoadErrorMessage } from '../../hooks/useTeacherAttachmentFile'
import { DOCX_BLOCKS_LAYER, imageLayerKey, useKeyedAnnotations } from '../../hooks/useKeyedAnnotations'
import { useDocumentZoom } from '../../hooks/useDocumentZoom'
import type { DocxPreviewBlockDto, DocxPreviewInlineDto, DocxPreviewTableCellDto, DocxStructuredPreviewDto } from '../../types/docxPreview.types'
import { HIGHLIGHT_COLORS, PEN_COLORS, type AnnotationContext, type AnnotationTool, type BlockNoteAnnotation, type ImageAnnotation, type SubmissionPageLayout } from '../../types/submissionAnnotation.types'
import { isImageAnnotation } from '../../utils/annotationGeometry'
import { DOCX_PAGE, paginateDocxBlocks, type DocxPageItem } from '../../utils/paginateDocxBlocks'
import { AnnotationToolbar } from '../annotation/AnnotationToolbar'
import { readStoredAnnotations, type ReadonlyReviewLayer } from '../annotation/ReadonlySubmissionMarks'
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
  score?: number | null
  maxScore?: number
  onSaveScore?: (score: number | null) => void
  readOnly?: boolean
  loadPreview?: () => Promise<DocxStructuredPreviewDto>
  readOnlyLayers?: ReadonlyReviewLayer[] | null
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

function TableCellView({ cell, header, imageLayer, preview }: { cell: DocxPreviewTableCellDto; header: boolean; imageLayer: ImageLayerProps; preview?: boolean }) {
  const Tag = header ? 'th' : 'td'
  return <Tag>
    {cell.inlines?.length ? cell.inlines.map((inline, index) => <InlineContent inline={inline} key={index} />) : cell.text}
    {cell.image ? (preview
      ? <img src={cell.image.dataUrl} alt="" />
      : <AnnotatedDocxImage image={cell.image} compact tool={imageLayer.tool} penColor={imageLayer.penColor} highlightColor={imageLayer.highlightColor} annotations={imageLayer.annotations} onChange={imageLayer.onChange} />) : null}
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

function storedLayer(layers: ReadonlyReviewLayer[] | null | undefined, key: string) {
  const layer = (layers ?? []).find(item => item.layerKey === key)
  return readStoredAnnotations(layer?.annotations)
}

export function DocxSubmissionPreview({ open, fileName, onClose, attachmentId = 'docx-preview', attemptId, context, score = null, maxScore = 0, onSaveScore, readOnly = false, loadPreview, readOnlyLayers }: Props) {
  const teacherPreview = useStructuredDocxPreview({
    enabled: open && !readOnly,
    assignmentId: context?.assignmentId,
    attemptId: attemptId ?? context?.attemptId,
    questionId: context?.questionId,
    attachmentId,
  })
  const studentPreview = useQuery({
    queryKey: ['student-review-docx', attemptId, attachmentId],
    queryFn: () => loadPreview!(),
    enabled: open && readOnly && Boolean(loadPreview),
    staleTime: Infinity,
    retry: 1,
  })
  const structured = readOnly ? studentPreview : teacherPreview
  const annotationContext = {
    ...(context ?? { assignmentId: 'demo', studentId: 'demo', questionId: 'demo' }),
    attemptId: readOnly ? undefined : attemptId ?? context?.attemptId,
  }
  const imageHashes = useMemo(() => collectImageHashes(structured.data?.blocks ?? []), [structured.data?.blocks])
  const layerKeys = useMemo(() => [...imageHashes.map(imageLayerKey), DOCX_BLOCKS_LAYER], [imageHashes])
  const store = useKeyedAnnotations({ ...annotationContext, attachmentId }, layerKeys)
  const zoom = useDocumentZoom({ open })
  const [tool, setTool] = useState<AnnotationTool>('pan')
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0])
  const [highlightColor, setHighlightColor] = useState<string>(HIGHLIGHT_COLORS[0])
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [draftScore, setDraftScore] = useState<number | null>(score)
  const [page, setPage] = useState(0)
  const [pageLayout, setPageLayout] = useState<SubmissionPageLayout>('single')
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const pageRefs = useRef<(HTMLElement | null)[]>([])
  const warnings = structured.data?.warnings ?? []
  const blocks = structured.data?.blocks ?? []
  const pages = useMemo(() => paginateDocxBlocks(blocks), [blocks])
  const facing = pageLayout === 'facing' && pages.length > 1
  const lastIndex = Math.max(pages.length - 1, 0)
  const spreadStart = facing ? page - (page % 2) : page
  const facingRight = facing && spreadStart + 1 <= lastIndex ? spreadStart + 1 : null
  const pagerStep = facing ? 2 : 1
  const bindStage = zoom.stageRef

  useEffect(() => {
    if (!open) return
    setTool('pan')
    setPage(0)
    setPageLayout('single')
    setDraftScore(score)
  }, [open, attachmentId, score])

  useEffect(() => {
    const columns = facing ? 2 : 1
    const rows = Math.max(1, Math.ceil(pages.length / columns))
    const width = facing ? DOCX_PAGE.width * 2 + DOCX_PAGE.gap : DOCX_PAGE.width
    const height = rows * DOCX_PAGE.height + Math.max(0, rows - 1) * DOCX_PAGE.gap
    zoom.setPaperSize(current => current.width === width && current.height === height ? current : { width, height })
  }, [facing, pages.length, zoom.setPaperSize])

  const goToPage = (index: number) => {
    const next = Math.max(0, Math.min(lastIndex, index))
    setPage(next)
    const sheet = pageRefs.current[next]
    if (sheet && typeof sheet.scrollIntoView === 'function') {
      sheet.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  const activeTool: AnnotationTool = readOnly ? 'pan' : tool
  const blockNotes = (readOnly ? storedLayer(readOnlyLayers, DOCX_BLOCKS_LAYER) : store.layers[DOCX_BLOCKS_LAYER] ?? []).filter((item): item is BlockNoteAnnotation => item.type === 'block_note')
  const notesByBlock = (index: number) => blockNotes.filter(note => note.blockIndex === index)

  const imageLayer = (sha256: string): ImageLayerProps => ({
    tool: activeTool,
    penColor,
    highlightColor,
    annotations: (readOnly ? storedLayer(readOnlyLayers, imageLayerKey(sha256)) : store.layers[imageLayerKey(sha256)] ?? []).filter(isImageAnnotation),
    onChange: readOnly ? () => undefined : items => store.edit(imageLayerKey(sha256), items),
  })

  const addBlockNote = (blockIndex: number, text: string) => {
    store.edit(DOCX_BLOCKS_LAYER, [...blockNotes, { id: createId(), type: 'block_note', blockIndex, text, color: '#4a3910' }])
  }

  const removeBlockNote = (id: string) => {
    store.edit(DOCX_BLOCKS_LAYER, blockNotes.filter(note => note.id !== id))
  }

  const scoreChanged = draftScore !== score
  const dirty = store.hasChanges || scoreChanged

  const save = async (closeAfter = false) => {
    if (draftScore !== null && (draftScore < 0 || draftScore > maxScore)) {
      void message.error(`Điểm phải từ 0 đến ${maxScore}.`)
      return false
    }
    const ok = await store.save()
    if (!ok) {
      void message.error('Không lưu được ghi chú. Bản nháp vẫn còn trên màn hình.')
      return false
    }
    onSaveScore?.(draftScore)
    void message.success('Đã lưu ghi chú và điểm.')
    if (closeAfter) onClose()
    return true
  }

  const requestClose = () => {
    if (readOnly || !dirty) onClose()
    else setCloseConfirm(true)
  }

  const renderTable = (block: DocxPreviewBlockDto, preview: boolean, slice?: DocxPageItem) => {
    const rows = block.rows ?? []
    const start = slice?.rowStart ?? 0
    const end = slice?.rowEnd ?? rows.length
    const bodyRows = rows.slice(start, end)
    const repeatHeader = start > 0 && rows[0]
    const layer = imageLayer
    const cellLayer = (cell: DocxPreviewTableCellDto): ImageLayerProps => (
      cell.image ? layer(cell.image.sha256) : { tool, penColor, highlightColor, annotations: [], onChange: () => undefined }
    )
    return <div className="docx-submission-preview__table-scroll"><table><tbody>
      {repeatHeader ? <tr key="header">{rows[0].cells.map((cell, cellIndex) => <TableCellView cell={cell} header preview={preview} key={cellIndex} imageLayer={cellLayer(cell)} />)}</tr> : null}
      {bodyRows.map((row, offset) => {
        const rowIndex = start + offset
        return <tr key={rowIndex}>{row.cells.map((cell, cellIndex) => <TableCellView cell={cell} header={rowIndex === 0} preview={preview} key={cellIndex} imageLayer={cellLayer(cell)} />)}</tr>
      })}
    </tbody></table></div>
  }

  const renderBlock = (block: DocxPreviewBlockDto, index: number, preview = false, slice?: DocxPageItem) => {
    if (block.type === 'image' && block.image) {
      if (preview) return <figure><img src={block.image.dataUrl} alt="" /></figure>
      const layer = imageLayer(block.image.sha256)
      return <AnnotatedDocxImage image={block.image} tool={layer.tool} penColor={layer.penColor} highlightColor={layer.highlightColor} annotations={layer.annotations} onChange={layer.onChange} />
    }
    if (block.type === 'page_break') return preview ? null : <hr className="docx-submission-preview__page-break" />
    const body = block.type === 'paragraph'
      ? <p>{block.inlines?.map((inline, inlineIndex) => <InlineContent inline={inline} key={inlineIndex} />)}</p>
      : block.type === 'table'
        ? renderTable(block, preview, slice)
        : block.type === 'equation' && block.latex
          ? <Equation latex={block.latex} display />
          : null
    if (!body) return null
    if (preview) return <div className="docx-submission-preview__block">{body}</div>
    return <NoteableBlock tool={activeTool} notes={notesByBlock(index)} onAdd={text => addBlockNote(index, text)} onRemove={removeBlockNote}>{body}</NoteableBlock>
  }

  const renderPageBlocks = (pageIndex: number, preview = false) => (pages[pageIndex] ?? []).map((item) => (
    <BlockErrorBoundary key={`${item.blockIndex}:${item.rowStart ?? 0}`}>{renderBlock(blocks[item.blockIndex], item.blockIndex, preview, item)}</BlockErrorBoundary>
  ))

  return <>
    <Modal open={open} onCancel={requestClose} footer={null} closable={false} centered={false} width="calc(100% - 48px)" rootClassName="docx-submission-preview-modal" styles={{ wrapper: { height: '100%' }, container: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }, body: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden', padding: 0, flex: 1 } }}>
      <section className={`docx-submission-preview${readOnly ? ' is-readonly' : ''}`} aria-label={fileName}>
        {warnings.length > 0 && <div className="docx-submission-preview__warnings"><WarningOutlined /> {warnings.slice(0, 3).join(' · ')}</div>}
        <AnnotationToolbar
          tool={activeTool}
          readOnly={readOnly}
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
          showPageLayout={pages.length > 1}
          pageLayout={pageLayout}
          onPageLayout={setPageLayout}
          clearLabel="Xóa ghi chú tài liệu"
          canClear={store.hasAny}
          onClear={() => setClearConfirm(true)}
        />
        <div className="submission-annotation__body docx-submission-preview__workspace">
          <aside>
            {pages.map((_, index) => (
              <button type="button" key={index} className={index === page ? 'is-active' : ''} onClick={() => goToPage(index)}>
                <span className="submission-annotation__thumbnail-media">
                  <span className="docx-submission-preview__thumb" aria-hidden>
                    <article className="docx-submission-preview__page">{renderPageBlocks(index, true)}</article>
                  </span>
                </span>
                <small>Trang {index + 1}</small>
              </button>
            ))}
          </aside>
          <section>
            <div
              className="docx-submission-preview__stage"
              ref={bindStage}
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
              {structured.isError && <ErrorState detail={readOnly ? reviewLoadErrorMessage(structured.error) : attachmentFileErrorMessage(structured.error)} onRetry={() => { void structured.refetch() }} />}
              {!structured.isLoading && !structured.isError && <div className="docx-submission-preview__paper-slot" style={{ width: zoom.paper.width * zoom.scale, height: zoom.paper.height * zoom.scale }}>
                <div className={`docx-submission-preview__spread${facing ? ' is-facing' : ''}`} style={{ transform: `scale(${zoom.scale})`, width: zoom.paper.width }}>
                  {pages.map((_, pageIndex) => (
                    <article
                      className="docx-submission-preview__page"
                      key={pageIndex}
                      aria-label={`Trang ${pageIndex + 1}`}
                      ref={node => { pageRefs.current[pageIndex] = node }}
                    >
                      {renderPageBlocks(pageIndex)}
                    </article>
                  ))}
                </div>
              </div>}
            </div>
          </section>
        </div>
        <footer className="submission-annotation__footer">
          {readOnly ? <span /> : <label>Điểm câu tự luận <InputNumber min={0} max={maxScore} step={0.5} value={draftScore ?? undefined} onChange={value => setDraftScore(typeof value === 'number' ? value : null)} /><span>/ {maxScore}</span></label>}
          <div className="submission-annotation__pager" role="navigation" aria-label="Trang bài nộp">
            <button type="button" disabled={!spreadStart} onClick={() => goToPage(spreadStart - pagerStep)} aria-label="Trang trước"><LeftOutlined /></button>
            <span>{facing && facingRight != null ? `Trang ${spreadStart + 1}–${facingRight + 1}` : `Trang ${Math.min(page, lastIndex) + 1}`}</span>
            <button type="button" disabled={spreadStart + pagerStep > lastIndex} onClick={() => goToPage(spreadStart + pagerStep)} aria-label="Trang sau"><RightOutlined /></button>
          </div>
          <div>
            <Button onClick={requestClose}>Đóng</Button>
            {!readOnly && <Button type="primary" icon={<SaveOutlined />} onClick={() => { void save() }}>Lưu</Button>}
          </div>
        </footer>
      </section>
    </Modal>
    <Modal centered zIndex={2200} getContainer={() => document.body} open={clearConfirm} title="Xóa toàn bộ ghi chú trên tài liệu này?" okText="Xóa ghi chú" cancelText="Hủy" okButtonProps={{ danger: true }} onOk={() => { store.clearAll(); setClearConfirm(false) }} onCancel={() => setClearConfirm(false)}>Nét vẽ trên ảnh và ghi chú theo đoạn sẽ bị xóa. Bạn có thể hoàn tác ngay sau đó.</Modal>
    <Modal centered zIndex={2200} getContainer={() => document.body} open={closeConfirm} title="Lưu thay đổi trước khi đóng?" footer={<div className="submission-annotation__confirm-actions"><Button onClick={() => setCloseConfirm(false)}>Tiếp tục chỉnh sửa</Button><Button danger onClick={() => { store.discard(); setDraftScore(score); setCloseConfirm(false); onClose() }}>Không lưu</Button><Button type="primary" onClick={() => { void save(true).then((ok) => { if (ok) setCloseConfirm(false) }) }}>Lưu và đóng</Button></div>} onCancel={() => setCloseConfirm(false)}>Bạn có muốn lưu ghi chú và điểm trước khi đóng?</Modal>
  </>
}
