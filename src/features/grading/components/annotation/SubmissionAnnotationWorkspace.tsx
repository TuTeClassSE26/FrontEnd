import { CheckCircleFilled, LeftOutlined, RightOutlined, SaveOutlined } from '@ant-design/icons'
import { Button, InputNumber, Modal, message } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useAnnotationViewer } from '../../hooks/useAnnotationViewer'
import { useMultiAttachmentAnnotations } from '../../hooks/useMultiAttachmentAnnotations'
import { usePdfDocument } from '../../hooks/usePdfDocument'
import { useSubmissionAnnotations } from '../../hooks/useSubmissionAnnotations'
import { reviewBlobErrorMessage, useTeacherAttachmentFile } from '../../hooks/useTeacherAttachmentFile'
import { HIGHLIGHT_COLORS, PEN_COLORS, type AnnotationContext, type AnnotationTool, type SubmissionMediaDimensions, type SubmissionAttachment, type SubmissionPageLayout } from '../../types/submissionAnnotation.types'
import { isImageAnnotation } from '../../utils/annotationGeometry'
import { AnnotationCanvas } from './AnnotationCanvas'
import { AnnotationToolbar } from './AnnotationToolbar'
import { readStoredAnnotations, type ReadonlyReviewLayer } from './ReadonlySubmissionMarks'
import './submission-annotation.css'

const CONFIRM_Z = 2200

interface Props {
  open: boolean
  attachment: SubmissionAttachment | null
  imageAttachments?: SubmissionAttachment[]
  context: Omit<AnnotationContext, 'attachmentId' | 'pageIndex'>
  initialPageIndex?: number
  score: number | null
  maxScore: number
  onSaveScore: (score: number | null) => void
  onClose: () => void
  readOnly?: boolean
  loadFile?: (attachmentId: string) => Promise<Blob>
  readOnlyLayers?: ReadonlyReviewLayer[] | null
  readOnlyLayersByAttachment?: Record<string, ReadonlyReviewLayer[] | null | undefined>
}

interface ImageSlide {
  attachment: SubmissionAttachment
  pageIndex: number
}

function flattenImageSlides(attachments: SubmissionAttachment[]): ImageSlide[] {
  return attachments.flatMap((item) => Array.from({ length: Math.max(item.pageCount, 1) }, (_, pageIndex) => ({ attachment: item, pageIndex })))
}

interface PdfPageProps {
  pdf: PDFDocumentProxy | null
  page: number
  isLoading?: boolean
  failedMessage?: string
  onReady?: (dimensions: SubmissionMediaDimensions) => void
}

function useLoadedBlob(
  enabled: boolean,
  attachmentId: string | undefined,
  loadFile?: (attachmentId: string) => Promise<Blob>,
) {
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [objectUrl, setObjectUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  useEffect(() => {
    if (!enabled || !loadFile || !attachmentId) {
      setBytes(null)
      setObjectUrl('')
      setErrorMessage(undefined)
      setIsLoading(false)
      return
    }
    let cancelled = false
    let url = ''
    setIsLoading(true)
    setErrorMessage(undefined)
    void loadFile(attachmentId)
      .then(async blob => {
        if (!(blob instanceof Blob) || typeof blob.arrayBuffer !== 'function') {
          throw new Error('Không tải được tệp bài làm.')
        }
        const buffer = new Uint8Array(await blob.arrayBuffer())
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setBytes(buffer)
        setObjectUrl(url)
        setIsLoading(false)
      })
      .catch(async (error: unknown) => {
        const message = await reviewBlobErrorMessage(error)
        if (cancelled) return
        setBytes(null)
        setObjectUrl('')
        setErrorMessage(message)
        setIsLoading(false)
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [attachmentId, enabled, loadFile])

  return { bytes, objectUrl, isLoading, isError: Boolean(errorMessage), errorMessage }
}

function marksOnPage(layers: ReadonlyReviewLayer[] | null | undefined, pageIndex: number) {
  const layer = (layers ?? []).find(item => item.pageIndex === pageIndex || item.layerKey === String(pageIndex))
  return readStoredAnnotations(layer?.annotations).filter(isImageAnnotation)
}

function PdfPage({ pdf, page, isLoading, failedMessage, onReady }: PdfPageProps) {
  const [src, setSrc] = useState('')
  const [parseError, setParseError] = useState('')
  useEffect(() => {
    let cancelled = false
    setSrc('')
    setParseError('')
    if (!pdf) return
    void (async () => {
      const pdfPage = await pdf.getPage(page)
      if (cancelled || typeof window === 'undefined') return
      const naturalViewport = pdfPage.getViewport({ scale: 1 })
      const renderViewport = pdfPage.getViewport({ scale: 1.5 })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.ceil(renderViewport.width)
      canvas.height = Math.ceil(renderViewport.height)
      const context = canvas.getContext('2d')
      if (context) {
        await pdfPage.render({ canvas, canvasContext: context, viewport: renderViewport }).promise
      }
      if (!cancelled) {
        setSrc(context ? canvas.toDataURL('image/png') : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
        onReady?.({ width: naturalViewport.width, height: naturalViewport.height })
      }
    })().catch((error: unknown) => {
      if (!cancelled) {
        setSrc('')
        setParseError(error instanceof Error ? error.message : 'Không đọc được PDF.')
      }
    })
    return () => {
      cancelled = true
    }
  }, [onReady, page, pdf])
  if (failedMessage) {
    return <span className="submission-annotation__loading">{failedMessage}</span>
  }
  if (parseError) {
    return <span className="submission-annotation__loading">Không đọc được PDF. {parseError}</span>
  }
  if (!src) {
    return <span className="submission-annotation__loading">{isLoading || !pdf ? 'Đang tải trang…' : `Đang tải trang ${page}…`}</span>
  }
  return <img src={src} alt={`Trang PDF ${page}`} draggable={false}/>
}

export function SubmissionAnnotationWorkspace({ open, attachment, imageAttachments, context, initialPageIndex = 0, score, maxScore, onSaveScore, onClose, readOnly = false, loadFile, readOnlyLayers, readOnlyLayersByAttachment }: Props) {
  const galleryAttachments = attachment?.kind === 'images'
    ? (imageAttachments && imageAttachments.length > 0 ? imageAttachments : [attachment])
    : []
  const isGallery = galleryAttachments.length > 0
  const slides = useMemo(
    () => flattenImageSlides(galleryAttachments),
    [galleryAttachments.map((item) => `${item.attachmentId}:${item.pageCount}`).join('|')],
  )
  const [slideIndex, setSlideIndex] = useState(0)
  const [page, setPage] = useState(initialPageIndex)
  const [tool, setTool] = useState<AnnotationTool>('pan')
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0])
  const [highlightColor, setHighlightColor] = useState<string>(HIGHLIGHT_COLORS[0])
  const [draftScore, setDraftScore] = useState<number | null>(score)
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [pageLayout, setPageLayout] = useState<SubmissionPageLayout>('single')
  const pageRefs = useRef<(HTMLElement | null)[]>([])
  const activeSlide = slides[Math.min(slideIndex, Math.max(slides.length - 1, 0))]
  const activeAttachment = isGallery ? activeSlide?.attachment ?? attachment : attachment
  const viewingContext = readOnly ? { ...context, attemptId: undefined } : context
  const teacherFile = useTeacherAttachmentFile({
    enabled: open && Boolean(activeAttachment) && !loadFile,
    assignmentId: context.assignmentId,
    attemptId: context.attemptId,
    questionId: context.questionId,
    attachmentId: activeAttachment?.attachmentId,
  })
  const providedFile = useLoadedBlob(open && Boolean(loadFile), activeAttachment?.attachmentId, loadFile)
  const file = loadFile ? providedFile : teacherFile
  const pdf = usePdfDocument(!isGallery && attachment?.kind === 'pdf' ? file.bytes : null)
  const pageCount = isGallery ? 0 : Math.max(pdf.numPages, attachment?.pageCount || 1)
  const facing = !isGallery && attachment?.kind === 'pdf' && pageLayout === 'facing' && pageCount > 1
  const spreadStart = facing ? page - (page % 2) : isGallery ? slideIndex : page
  const facingRight = facing && spreadStart + 1 < pageCount ? spreadStart + 1 : null
  const activePage = isGallery ? activeSlide?.pageIndex ?? 0 : page
  const pageKey = isGallery
    ? `${activeAttachment?.attachmentId ?? 'none'}:${activePage}`
    : attachment?.attachmentId ?? 'none'
  const viewer = useAnnotationViewer({ open, pageKey, columns: facing ? 2 : 1 })
  const galleryStore = useMultiAttachmentAnnotations(viewingContext, galleryAttachments, open && isGallery && !readOnly)
  const pdfStore = useSubmissionAnnotations(
    { ...viewingContext, attachmentId: isGallery || readOnly ? '' : attachment?.attachmentId ?? '' },
    pageCount,
  )

  useEffect(() => {
    if (!open || !attachment) return
    if (isGallery) {
      const index = slides.findIndex((slide) => slide.attachment.attachmentId === attachment.attachmentId)
      setSlideIndex(index >= 0 ? index : 0)
    } else {
      setPage(initialPageIndex)
    }
    setDraftScore(score)
    setTool('pan')
    setPageLayout('single')
  }, [attachment?.attachmentId, initialPageIndex, open, score])

  if (!attachment || !activeAttachment) return null

  const storeDirty = isGallery ? galleryStore.hasChanges : pdfStore.hasChanges
  const scoreChanged = draftScore !== score
  const dirty = storeDirty || scoreChanged
  const imageUrl = file.objectUrl || activeAttachment.imageUrls?.[activePage]
  const layersOf = (attachmentId: string | undefined) => (
    readOnlyLayersByAttachment && attachmentId && Object.prototype.hasOwnProperty.call(readOnlyLayersByAttachment, attachmentId)
      ? readOnlyLayersByAttachment[attachmentId]
      : readOnlyLayers
  )
  const pageAnnotations = (readOnly
    ? marksOnPage(layersOf(activeAttachment.attachmentId), activePage)
    : isGallery
      ? galleryStore.pagesOf(activeAttachment.attachmentId)[activePage] ?? []
      : pdfStore.pages[activePage] ?? []
  ).filter(isImageAnnotation)
  const hasPageAnnotations = (target: { attachmentId: string; pageIndex: number }) => (
    readOnly
      ? marksOnPage(layersOf(target.attachmentId), target.pageIndex).length > 0
      : isGallery
        ? Boolean(galleryStore.pagesOf(target.attachmentId)[target.pageIndex]?.length)
        : Boolean(pdfStore.pages[target.pageIndex]?.length)
  )
  const lastIndex = isGallery ? slides.length - 1 : pageCount - 1
  const currentIndex = isGallery ? slideIndex : page
  const pagerIndex = isGallery ? slideIndex : spreadStart
  const pagerStep = facing ? 2 : 1
  const pagerLabel = isGallery
    ? `Ảnh ${currentIndex + 1}`
    : facing && facingRight != null
      ? `Trang ${spreadStart + 1}–${facingRight + 1}`
      : `Trang ${currentIndex + 1}`
  const selectIndex = (next: number) => {
    const clamped = Math.max(0, Math.min(lastIndex, next))
    if (isGallery) {
      setSlideIndex(clamped)
      return
    }
    setPage(clamped)
    const sheet = pageRefs.current[clamped]
    if (sheet && typeof sheet.scrollIntoView === 'function') {
      sheet.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  const hasAnyAnnotations = isGallery ? galleryStore.hasAny : pdfStore.hasAny
  const editCurrent = (next: typeof pageAnnotations) => {
    if (isGallery) galleryStore.edit(activeAttachment.attachmentId, activePage, next)
    else pdfStore.edit(activePage, next)
  }

  const save = async (closeAfter = false) => {
    if (draftScore !== null && (draftScore < 0 || draftScore > maxScore)) {
      void message.error(`Điểm phải từ 0 đến ${maxScore}.`)
      return false
    }
    const saved = isGallery ? await galleryStore.save() : await pdfStore.save()
    if (!saved) {
      void message.error('Không lưu được ghi chú. Bản nháp vẫn còn trên màn hình.')
      return false
    }
    onSaveScore(draftScore)
    void message.success('Đã lưu ghi chú và điểm.')
    if (closeAfter) onClose()
    return true
  }

  const requestClose = () => {
    if (readOnly || !dirty) onClose()
    else setCloseConfirm(true)
  }
  const activeTool: AnnotationTool = readOnly ? 'pan' : tool

  return <>
    <Modal
      rootClassName="submission-annotation-root"
      className={`submission-annotation${readOnly ? ' is-readonly' : ''}`}
      open={open}
      onCancel={requestClose}
      footer={null}
      closable={false}
      mask={{ closable: false }}
      keyboard={false}
      destroyOnHidden
    >
      <AnnotationToolbar
        tool={activeTool}
        readOnly={readOnly}
        onToolChange={setTool}
        penColor={penColor}
        highlightColor={highlightColor}
        onPenColorChange={setPenColor}
        onHighlightColorChange={setHighlightColor}
        canUndo={isGallery ? galleryStore.canUndo(activeAttachment.attachmentId, activePage) : pdfStore.canUndo(activePage)}
        canRedo={isGallery ? galleryStore.canRedo(activeAttachment.attachmentId, activePage) : pdfStore.canRedo(activePage)}
        onUndo={() => { if (isGallery) galleryStore.undo(activeAttachment.attachmentId, activePage); else pdfStore.undo(activePage) }}
        onRedo={() => { if (isGallery) galleryStore.redo(activeAttachment.attachmentId, activePage); else pdfStore.redo(activePage) }}
        zoomPercent={viewer.zoomPercent}
        canZoomOut={viewer.canZoomOut}
        canZoomIn={viewer.canZoomIn}
        onZoomOut={() => viewer.adjustZoom(-25)}
        onZoomIn={() => viewer.adjustZoom(25)}
        viewMode={viewer.mode}
        onViewMode={viewer.setMode}
        showPageLayout={!isGallery && activeAttachment.kind === 'pdf' && pageCount > 1}
        pageLayout={pageLayout}
        onPageLayout={setPageLayout}
        clearLabel="Xóa ghi chú tài liệu"
        canClear={hasAnyAnnotations}
        onClear={() => setClearConfirm(true)}
      />

      <div className="submission-annotation__body">
        <aside>{isGallery
          ? slides.map((slide, index) => <button type="button" key={`${slide.attachment.attachmentId}:${slide.pageIndex}`} className={index === slideIndex ? 'is-active' : ''} onClick={() => selectIndex(index)}>
            <span className="submission-annotation__thumbnail-media"><img src={slide.attachment.imageUrls?.[slide.pageIndex] ?? (slide.attachment.attachmentId === activeAttachment.attachmentId ? file.objectUrl : slide.attachment.imageUrls?.[0])} alt={`Ảnh ${index + 1}`} draggable={false}/> {hasPageAnnotations({ attachmentId: slide.attachment.attachmentId, pageIndex: slide.pageIndex }) && <CheckCircleFilled className="submission-annotation__annotated" aria-label="Có ghi chú"/>}</span>
            <small>Ảnh {index + 1}</small>
          </button>)
          : Array.from({ length: pageCount }, (_, index) => <button type="button" key={index} className={index === page ? 'is-active' : ''} onClick={() => selectIndex(index)}>
            <span className="submission-annotation__thumbnail-media"><PdfPage pdf={pdf.document} page={index + 1} isLoading={file.isLoading || pdf.isLoading} failedMessage={file.errorMessage || pdf.error}/> {hasPageAnnotations({ attachmentId: attachment.attachmentId, pageIndex: index }) && <CheckCircleFilled className="submission-annotation__annotated" aria-label="Có ghi chú"/>}</span>
            <small>Trang {index + 1}</small>
          </button>)}</aside>

        <section>
          <div className="submission-annotation__stage" ref={viewer.stageRef}>
            <div className={`submission-annotation__stage-content${isGallery ? '' : facing ? ' is-facing' : ' is-stack'}`}>
              {isGallery
                ? <AnnotationCanvas tool={activeTool} annotations={pageAnnotations} width={viewer.displayWidth} height={viewer.displayHeight} penColor={penColor} highlightColor={highlightColor} onChange={readOnly ? () => undefined : editCurrent}>
                  {readOnly && !imageUrl
                    ? <span className="submission-annotation__loading">{file.errorMessage || (file.isLoading ? 'Đang tải ảnh…' : 'Không có ảnh bài làm.')}</span>
                    : <img src={imageUrl} alt={`Bài nộp ${currentIndex + 1}`} draggable={false} onLoad={event => viewer.setMedia({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}/>}
                </AnnotationCanvas>
                : Array.from({ length: pageCount }, (_, index) => (
                  <article
                    className="submission-annotation__sheet"
                    key={index}
                    aria-label={`Trang ${index + 1}`}
                    ref={node => { pageRefs.current[index] = node }}
                  >
                    <AnnotationCanvas tool={activeTool} annotations={readOnly ? marksOnPage(layersOf(attachment.attachmentId), index) : (pdfStore.pages[index] ?? []).filter(isImageAnnotation)} width={viewer.displayWidth} height={viewer.displayHeight} penColor={penColor} highlightColor={highlightColor} onChange={readOnly ? () => undefined : next => pdfStore.edit(index, next)}>
                      <PdfPage pdf={pdf.document} page={index + 1} isLoading={file.isLoading || pdf.isLoading} failedMessage={file.errorMessage || pdf.error} onReady={index === 0 ? viewer.setMedia : undefined}/>
                    </AnnotationCanvas>
                  </article>
                ))}
            </div>
          </div>
        </section>
      </div>

      <footer className="submission-annotation__footer">
        {readOnly ? <span /> : <label>Điểm câu tự luận <InputNumber min={0} max={maxScore} step={0.5} value={draftScore ?? undefined} onChange={value => setDraftScore(typeof value === 'number' ? value : null)}/><span>/ {maxScore}</span></label>}
        <div className="submission-annotation__pager" role="navigation" aria-label="Trang bài nộp">
          <button type="button" disabled={!pagerIndex} onClick={() => selectIndex(pagerIndex - pagerStep)} aria-label="Trang trước"><LeftOutlined/></button>
          <span>{pagerLabel}</span>
          <button type="button" disabled={pagerIndex + pagerStep > lastIndex} onClick={() => selectIndex(pagerIndex + pagerStep)} aria-label="Trang sau"><RightOutlined/></button>
        </div>
        <div><Button onClick={requestClose}>Đóng</Button>{!readOnly && <Button type="primary" icon={<SaveOutlined/>} onClick={() => { void save() }}>Lưu</Button>}</div>
      </footer>
    </Modal>

    <Modal centered zIndex={CONFIRM_Z} getContainer={() => document.body} open={clearConfirm} title="Xóa toàn bộ ghi chú trên tài liệu này?" okText="Xóa ghi chú" cancelText="Hủy" okButtonProps={{ danger: true }} onOk={() => { if (isGallery) galleryStore.clearAll(); else pdfStore.clearAll(); setClearConfirm(false) }} onCancel={() => setClearConfirm(false)}>Nét vẽ, highlight và ghi chú trên toàn bộ tài liệu sẽ bị xóa. Bạn có thể hoàn tác ngay sau đó.</Modal>
    <Modal centered zIndex={CONFIRM_Z} getContainer={() => document.body} open={closeConfirm} title="Lưu thay đổi trước khi đóng?" footer={<div className="submission-annotation__confirm-actions"><Button onClick={() => setCloseConfirm(false)}>Tiếp tục chỉnh sửa</Button><Button danger onClick={() => { if (isGallery) galleryStore.discard(); else pdfStore.discard(); setDraftScore(score); setCloseConfirm(false); onClose() }}>Không lưu</Button><Button type="primary" onClick={() => { void save(true).then((ok) => { if (ok) setCloseConfirm(false) }) }}>Lưu và đóng</Button></div>} onCancel={() => setCloseConfirm(false)}>Bạn có muốn lưu ghi chú và điểm trước khi đóng?</Modal>
  </>
}
