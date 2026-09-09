import {
  CheckCircleFilled,
  DeleteOutlined,
  DragOutlined,
  EditOutlined,
  ExpandOutlined,
  HighlightOutlined,
  LeftOutlined,
  MessageOutlined,
  RedoOutlined,
  RightOutlined,
  SaveOutlined,
  UndoOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from '@ant-design/icons'
import { Button, InputNumber, Modal, message } from 'antd'
import { useEffect, useState } from 'react'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useAnnotationViewer } from '../../hooks/useAnnotationViewer'
import { useSubmissionAnnotations } from '../../hooks/useSubmissionAnnotations'
import type { AnnotationContext, AnnotationTool, SubmissionMediaDimensions, SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { AnnotationCanvas } from './AnnotationCanvas'
import { EraserIcon } from './EraserIcon'
import './submission-annotation.css'

GlobalWorkerOptions.workerSrc = pdfWorker

interface Props {
  open: boolean
  attachment: SubmissionAttachment | null
  context: Omit<AnnotationContext, 'attachmentId' | 'pageIndex'>
  initialPageIndex?: number
  score: number | null
  maxScore: number
  onSaveScore: (score: number | null) => void
  onClose: () => void
}

interface PdfPageProps {
  url: string
  page: number
  onReady?: (dimensions: SubmissionMediaDimensions) => void
}

function PdfPage({ url, page, onReady }: PdfPageProps) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let cancelled = false
    let loadingTask: ReturnType<typeof getDocument> | undefined
    void (async () => {
      loadingTask = getDocument({ url })
      const document = await loadingTask.promise
      const pdfPage = await document.getPage(page)
      const naturalViewport = pdfPage.getViewport({ scale: 1 })
      const renderViewport = pdfPage.getViewport({ scale: 1.5 })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.ceil(renderViewport.width)
      canvas.height = Math.ceil(renderViewport.height)
      await pdfPage.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport: renderViewport }).promise
      if (!cancelled) {
        setSrc(canvas.toDataURL('image/png'))
        onReady?.({ width: naturalViewport.width, height: naturalViewport.height })
      }
    })().catch(() => {
      if (!cancelled) setSrc('')
    })
    return () => {
      cancelled = true
      void loadingTask?.destroy()
    }
  }, [onReady, page, url])
  return src ? <img src={src} alt={`Trang PDF ${page}`} draggable={false}/> : <span className="submission-annotation__loading">Đang tải trang {page}…</span>
}

export function SubmissionAnnotationWorkspace({ open, attachment, context, initialPageIndex = 0, score, maxScore, onSaveScore, onClose }: Props) {
  const [page, setPage] = useState(initialPageIndex)
  const [tool, setTool] = useState<AnnotationTool>('pan')
  const [draftScore, setDraftScore] = useState<number | null>(score)
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const pageKey = `${attachment?.attachmentId ?? 'none'}:${page}`
  const viewer = useAnnotationViewer({ open, pageKey })
  const store = useSubmissionAnnotations({ ...context, attachmentId: attachment?.attachmentId ?? '' }, attachment?.pageCount ?? 0)

  useEffect(() => {
    if (!open) return
    setPage(initialPageIndex)
    setDraftScore(score)
    setTool('pan')
  }, [attachment?.attachmentId, initialPageIndex, open, score])

  if (!attachment) return null

  const scoreChanged = draftScore !== score
  const dirty = store.hasChanges || scoreChanged
  const imageUrl = attachment.imageUrls?.[page]
  const hasPageAnnotations = (pageIndex: number) => Boolean(store.pages[pageIndex]?.length)
  const selectPage = (next: number) => setPage(Math.max(0, Math.min(attachment.pageCount - 1, next)))

  const save = (closeAfter = false) => {
    if (draftScore !== null && (draftScore < 0 || draftScore > maxScore)) {
      void message.error(`Điểm phải từ 0 đến ${maxScore}.`)
      return false
    }
    if (!store.save()) {
      void message.error('Không thể lưu ghi chú trên trình duyệt.')
      return false
    }
    onSaveScore(draftScore)
    void message.success('Đã lưu ghi chú và điểm.')
    if (closeAfter) onClose()
    return true
  }

  const requestClose = () => {
    if (dirty) setCloseConfirm(true)
    else onClose()
  }

  const tools = [
    { key: 'pan' as const, icon: <DragOutlined/>, label: 'Di chuyển' },
    { key: 'pen' as const, icon: <EditOutlined/>, label: 'Viết' },
    { key: 'highlight' as const, icon: <HighlightOutlined/>, label: 'Highlight' },
    { key: 'note' as const, icon: <MessageOutlined/>, label: 'Ghi chú' },
    { key: 'eraser' as const, icon: <EraserIcon/>, label: 'Tẩy' },
  ]

  return <>
    <Modal
      rootClassName="submission-annotation-root"
      className="submission-annotation"
      open={open}
      onCancel={requestClose}
      footer={null}
      closable={false}
      mask={{ closable: false }}
      keyboard={false}
      getContainer={false}
      destroyOnHidden
    >
      <header className="submission-annotation__header">
        <div><strong>{attachment.title}</strong><small>{attachment.description} · {page + 1}/{attachment.pageCount}</small></div>
        <button type="button" onClick={requestClose}>Đóng</button>
      </header>

      <div className="submission-annotation__tools">
        {tools.map(item => <button key={item.key} type="button" className={tool === item.key ? 'is-active' : ''} onClick={() => setTool(item.key)}>{item.icon}{item.label}</button>)}
        <span className="submission-annotation__divider"/>
        <button type="button" disabled={!store.canUndo(page)} onClick={() => store.undo(page)}><UndoOutlined/>Hoàn tác</button>
        <button type="button" disabled={!store.canRedo(page)} onClick={() => store.redo(page)}><RedoOutlined/>Làm lại</button>
        <span className="submission-annotation__divider"/>
        <button type="button" disabled={!viewer.canZoomOut} onClick={() => viewer.adjustZoom(-25)} aria-label="Thu nhỏ"><ZoomOutOutlined/></button>
        <b>{viewer.zoomPercent}%</b>
        <button type="button" disabled={!viewer.canZoomIn} onClick={() => viewer.adjustZoom(25)} aria-label="Phóng to"><ZoomInOutlined/></button>
        <button type="button" className={viewer.mode === 'fit-page' ? 'is-active' : ''} onClick={() => viewer.setMode('fit-page')}><ExpandOutlined/>Vừa khung</button>
        <button type="button" className={viewer.mode === 'fit-width' ? 'is-active' : ''} onClick={() => viewer.setMode('fit-width')}>Vừa chiều rộng</button>
        <button type="button" className={viewer.mode === 'actual' ? 'is-active' : ''} onClick={() => viewer.setMode('actual')}>100%</button>
        <span className="submission-annotation__tools-spacer"/>
        <button type="button" className="submission-annotation__clear-page" disabled={!hasPageAnnotations(page)} onClick={() => setClearConfirm(true)}><DeleteOutlined/>Xóa ghi chú trang</button>
      </div>

      <div className="submission-annotation__body">
        <aside>{Array.from({ length: attachment.pageCount }, (_, index) => <button type="button" key={index} className={index === page ? 'is-active' : ''} onClick={() => selectPage(index)}>
          <span className="submission-annotation__thumbnail-media">{attachment.kind === 'pdf' && attachment.pdfUrl ? <PdfPage url={attachment.pdfUrl} page={index + 1}/> : <img src={attachment.imageUrls?.[index]} alt={`Ảnh ${index + 1}`} draggable={false}/>} {hasPageAnnotations(index) && <CheckCircleFilled className="submission-annotation__annotated" aria-label="Có ghi chú"/>}</span>
          <small>{attachment.kind === 'pdf' ? `Trang ${index + 1}` : `Ảnh ${index + 1}`}</small>
        </button>)}</aside>

        <section>
          <div className="submission-annotation__pager"><button type="button" disabled={!page} onClick={() => selectPage(page - 1)}><LeftOutlined/></button><span>{attachment.kind === 'pdf' ? 'Trang' : 'Ảnh'} {page + 1}</span><button type="button" disabled={page === attachment.pageCount - 1} onClick={() => selectPage(page + 1)}><RightOutlined/></button></div>
          <div className="submission-annotation__stage" ref={viewer.stageRef}>
            <div className="submission-annotation__stage-content">
              <AnnotationCanvas tool={tool} annotations={store.pages[page] ?? []} width={viewer.displayWidth} height={viewer.displayHeight} onChange={next => store.edit(page, next)}>
                {attachment.kind === 'pdf' && attachment.pdfUrl
                  ? <PdfPage url={attachment.pdfUrl} page={page + 1} onReady={viewer.setMedia}/>
                  : <img src={imageUrl} alt={`Bài nộp ${page + 1}`} draggable={false} onLoad={event => viewer.setMedia({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}/>} 
              </AnnotationCanvas>
            </div>
          </div>
        </section>
      </div>

      <footer className="submission-annotation__footer">
        <label>Điểm câu tự luận <InputNumber min={0} max={maxScore} step={0.5} value={draftScore ?? undefined} onChange={value => setDraftScore(typeof value === 'number' ? value : null)}/><span>/ {maxScore}</span></label>
        <div><Button onClick={requestClose}>Đóng</Button><Button type="primary" icon={<SaveOutlined/>} onClick={() => save()}>Lưu</Button></div>
      </footer>
    </Modal>

    <Modal open={clearConfirm} title="Xóa ghi chú trên trang này?" okText="Xóa ghi chú" cancelText="Hủy" okButtonProps={{ danger: true }} onOk={() => { store.edit(page, []); setClearConfirm(false) }} onCancel={() => setClearConfirm(false)}>Toàn bộ nét viết, highlight và ghi chú trên trang hiện tại sẽ bị xóa sau khi bạn lưu.</Modal>
    <Modal open={closeConfirm} title="Lưu thay đổi trước khi đóng?" footer={<div className="submission-annotation__confirm-actions"><Button onClick={() => setCloseConfirm(false)}>Tiếp tục chỉnh sửa</Button><Button danger onClick={() => { store.discard(); setDraftScore(score); setCloseConfirm(false); onClose() }}>Không lưu</Button><Button type="primary" onClick={() => { if (save(true)) setCloseConfirm(false) }}>Lưu và đóng</Button></div>} onCancel={() => setCloseConfirm(false)}>Bạn có muốn lưu ghi chú và điểm trước khi đóng?</Modal>
  </>
}
