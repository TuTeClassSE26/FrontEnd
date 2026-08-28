import { LeftOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons'
import { Alert, Button, Spin } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { AssignmentQuestion } from '../../../types/assignmentQuestion.types'
import type { AssignmentReviewBlock, AssignmentReviewIssue } from '../../../types/assignmentReview.types'
import { BboxOverlay, type BboxOverlayItem } from './BboxOverlay'

interface SourceDocumentPreviewProps {
  previewUrl: string | null
  question?: AssignmentQuestion
  blocks: AssignmentReviewBlock[]
  issues: AssignmentReviewIssue[]
  onRefreshPreview?: () => Promise<unknown>
}

export function SourceDocumentPreview({ previewUrl, question, blocks, issues, onRefreshPreview }: SourceDocumentPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pageWrapRef = useRef<HTMLDivElement>(null)
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [containerWidth, setContainerWidth] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const questionBlockIds = useMemo(() => new Set(question?.sourceBlockIds ?? []), [question?.sourceBlockIds])
  const selectedBlocks = useMemo(() => blocks.filter((block) => questionBlockIds.has(block.blockId)), [blocks, questionBlockIds])
  const selectedIssues = useMemo(() => issues.filter((issue) => issue.questionId === question?.questionId && issue.bbox), [issues, question?.questionId])
  const targetPage = selectedBlocks[0]?.pageNumber ?? selectedIssues[0]?.pageNumber ?? null

  useEffect(() => {
    if (targetPage && targetPage > 0) setPageNumber(targetPage)
  }, [targetPage, question?.questionId])

  useEffect(() => {
    const element = pageWrapRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setDocument(null)
    setError(null)
    if (!previewUrl) return
    setLoading(true)
    let cancelled = false
    let task: PDFDocumentLoadingTask | null = null
    void import('pdfjs-dist').then(({ GlobalWorkerOptions, getDocument }) => {
      if (cancelled) return
      GlobalWorkerOptions.workerSrc = pdfWorkerUrl
      task = getDocument({ url: previewUrl })
      return task.promise
    }).then((loaded) => {
      if (!loaded || cancelled) return
      setDocument(loaded)
      setPageNumber((current) => Math.min(Math.max(1, current), loaded.numPages))
    }).catch(() => { if (!cancelled) setError('Không thể tải bản xem trước tài liệu. URL có thể đã hết hạn.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true; if (task) void task.destroy() }
  }, [previewUrl])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!document || !canvas || containerWidth <= 0) return
    let cancelled = false
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | null = null
    void document.getPage(pageNumber).then((page) => {
      if (cancelled) return
      const baseViewport = page.getViewport({ scale: 1 })
      const cssWidth = Math.max(240, containerWidth - 24)
      const scale = cssWidth / baseViewport.width
      const viewport = page.getViewport({ scale })
      const pixelRatio = window.devicePixelRatio || 1
      canvas.width = Math.floor(viewport.width * pixelRatio)
      canvas.height = Math.floor(viewport.height * pixelRatio)
      canvas.style.width = `${viewport.width}px`
      canvas.style.height = `${viewport.height}px`
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is unavailable')
      renderTask = page.render({ canvas, canvasContext: context, viewport, transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0] })
      return renderTask.promise
    }).catch((renderError) => {
      if (!cancelled && renderError?.name !== 'RenderingCancelledException') setError('Không thể hiển thị trang tài liệu này.')
    })
    return () => { cancelled = true; renderTask?.cancel() }
  }, [containerWidth, document, pageNumber])

  const overlayItems = useMemo<BboxOverlayItem[]>(() => [
    ...selectedBlocks.filter((block) => block.pageNumber === pageNumber).map((block) => ({
      id: `block:${block.blockId}`, bbox: block.bbox, severity: 'INFO' as const, label: block.text ?? 'Vùng nguồn câu hỏi',
    })),
    ...selectedIssues.filter((issue) => issue.pageNumber === pageNumber && issue.bbox).map((issue) => ({
      id: `issue:${issue.issueId}`, bbox: issue.bbox!, severity: issue.severity, label: issue.message,
    })),
  ], [pageNumber, selectedBlocks, selectedIssues])

  if (!previewUrl) return <Alert type="info" showIcon message="Backend chưa cung cấp bản xem trước tài liệu." />
  if (error) return <Alert type="error" showIcon message={error} action={onRefreshPreview
    ? <Button icon={<ReloadOutlined />} onClick={() => void onRefreshPreview()}>Tải lại URL</Button>
    : undefined} />

  return <div className="teacher-exam-import__source-preview">
    <div className="teacher-exam-import__source-toolbar">
      <Button aria-label="Trang tài liệu trước" icon={<LeftOutlined />} disabled={!document || pageNumber <= 1} onClick={() => setPageNumber((page) => page - 1)} />
      <span>Trang {pageNumber}/{document?.numPages ?? '—'}</span>
      <Button aria-label="Trang tài liệu sau" icon={<RightOutlined />} disabled={!document || pageNumber >= document.numPages} onClick={() => setPageNumber((page) => page + 1)} />
    </div>
    {!selectedBlocks.length && !selectedIssues.length && <p className="teacher-exam-import__bbox-empty">Chưa có vùng nguồn để đánh dấu.</p>}
    <div className="teacher-exam-import__pdf-scroll" ref={pageWrapRef}>
      {loading && <Spin size="large" />}
      <div className="teacher-exam-import__pdf-page">
        <canvas ref={canvasRef} />
        <BboxOverlay items={overlayItems} />
      </div>
    </div>
  </div>
}
