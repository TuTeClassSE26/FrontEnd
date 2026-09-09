import { FileTextOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons'
import { Modal, Spin } from 'antd'
import DOMPurify from 'dompurify'
import { renderAsync } from 'docx-preview'
import katex from 'katex'
import * as mammoth from 'mammoth'
import { Component, type ReactNode, useLayoutEffect, useMemo, useState } from 'react'
import { useDocxPreviewSource, useLibreOfficeDocxPreview, useStructuredDocxPreview } from '../../hooks/useDocxPreview'
import {
  isIgnoredOfficeMathWarning,
  prepareDocxForBrowserPreview,
  prepareDocxForMammoth,
  renderDocxDomNode,
  wrapMammothHtml,
  toMammothInput,
} from '../../services/docxBrowserPreview.service'
import type { DocxPreviewBlockDto, DocxPreviewInlineDto, DocxPreviewMode, DocxPreviewTableCellDto } from '../../types/docxPreview.types'
import 'katex/dist/katex.min.css'
import './docx-submission-preview.css'

interface Props {
  open: boolean
  fileName: string
  onClose: () => void
}

const modes: Array<{ value: DocxPreviewMode; label: string; detail: string }> = [
  { value: 'structured', label: 'OpenXML', detail: 'Backend tách cấu trúc' },
  { value: 'libreoffice', label: 'LibreOffice HTML', detail: 'Backend chuyển đổi' },
  { value: 'docx-preview', label: 'docx-preview', detail: 'Frontend render trực tiếp' },
  { value: 'mammoth', label: 'Mammoth HTML', detail: 'Frontend chuyển HTML' },
]

function useHtmlUrl(html?: string) {
  const [url, setUrl] = useState<string>()
  useLayoutEffect(() => {
    if (!html) { setUrl(undefined); return }
    const next = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [html])
  return url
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

function TableCellView({ cell, header }: { cell: DocxPreviewTableCellDto; header: boolean }) {
  const Tag = header ? 'th' : 'td'
  return <Tag>
    {cell.inlines?.length ? cell.inlines.map((inline, index) => <InlineContent inline={inline} key={index} />) : cell.text}
    {cell.image ? <img src={cell.image.dataUrl} alt={cell.image.altText ?? 'Ảnh trong ô bảng'} /> : null}
  </Tag>
}

function StructuredBlock({ block }: { block: DocxPreviewBlockDto }) {
  if (block.type === 'paragraph') return <p>{block.inlines?.map((inline, index) => <InlineContent inline={inline} key={index} />)}</p>
  if (block.type === 'table') return <div className="docx-submission-preview__table-scroll"><table><tbody>{block.rows?.map((row, rowIndex) => <tr key={rowIndex}>{row.cells.map((cell, cellIndex) => <TableCellView cell={cell} header={rowIndex === 0} key={cellIndex} />)}</tr>)}</tbody></table></div>
  if (block.type === 'image' && block.image) return <figure><img src={block.image.dataUrl} alt={block.image.altText ?? 'Ảnh trong DOCX'} /><figcaption>Ảnh gốc · SHA-256 {block.image.sha256.slice(0, 12)}…</figcaption></figure>
  if (block.type === 'equation' && block.latex) return <Equation latex={block.latex} display />
  if (block.type === 'page_break') return <hr className="docx-submission-preview__page-break" />
  return null
}

function ErrorState({ detail, onRetry }: { detail?: string; onRetry: () => void }) {
  return <div className="docx-submission-preview__state"><WarningOutlined /><strong>Không thể hiển thị chế độ này.</strong><p>{detail ?? 'Kiểm tra Backend Development hoặc thử lại.'}</p><button type="button" onClick={onRetry}><ReloadOutlined /> Thử lại</button></div>
}

export function DocxSubmissionPreview({ open, fileName, onClose }: Props) {
  const [mode, setMode] = useState<DocxPreviewMode>('structured')
  const [mammothHtml, setMammothHtml] = useState<string>()
  const [mammothWarnings, setMammothWarnings] = useState<string[]>([])
  const [clientError, setClientError] = useState<string>()
  const [isRendering, setIsRendering] = useState(false)
  const [styleHost, setStyleHost] = useState<HTMLDivElement | null>(null)
  const [documentHost, setDocumentHost] = useState<HTMLDivElement | null>(null)
  const structured = useStructuredDocxPreview(open)
  const libreOffice = useLibreOfficeDocxPreview(open && mode === 'libreoffice')
  const source = useDocxPreviewSource(open && (mode === 'docx-preview' || mode === 'mammoth'))
  const libreOfficeUrl = useHtmlUrl(libreOffice.data)
  const mammothUrl = useHtmlUrl(mammothHtml)

  useLayoutEffect(() => {
    if (!open) setMode('structured')
  }, [open])

  useLayoutEffect(() => {
    if (mode !== 'docx-preview' || !source.data || !documentHost || !styleHost) return
    let active = true
    setIsRendering(true)
    setClientError(undefined)
    void prepareDocxForBrowserPreview(source.data)
      .then((prepared) => renderAsync(prepared, documentHost, styleHost, {
        className: 'docx-rendered',
        inWrapper: true,
        ignoreWidth: false,
        ignoreHeight: false,
        breakPages: true,
        renderHeaders: true,
        renderFooters: true,
        renderFootnotes: true,
        useBase64URL: true,
        h: renderDocxDomNode,
      }))
      .then(() => { if (active) setIsRendering(false) })
      .catch((error: unknown) => {
        if (!active) return
        setIsRendering(false)
        setClientError(error instanceof Error ? error.message : 'docx-preview không đọc được tài liệu.')
      })
    return () => { active = false }
  }, [mode, source.data, documentHost, styleHost])

  useLayoutEffect(() => {
    if (mode !== 'mammoth' || !source.data) return
    let active = true
    setClientError(undefined)
    setMammothHtml(undefined)
    void prepareDocxForMammoth(source.data)
      .then((prepared) => mammoth.convertToHtml(toMammothInput(prepared), {
        convertImage: mammoth.images.imgElement((image) => image.read('base64').then((data) => ({ src: `data:${image.contentType};base64,${data}` }))),
      }))
      .then((result) => {
        if (!active) return
        const safe = DOMPurify.sanitize(result.value, { FORBID_TAGS: ['script', 'object', 'embed'], FORBID_ATTR: ['onerror', 'onload'] })
        setMammothWarnings(result.messages.map((item) => item.message).filter((message) => !isIgnoredOfficeMathWarning(message)))
        setMammothHtml(wrapMammothHtml(safe))
      })
      .catch((error: unknown) => { if (active) setClientError(error instanceof Error ? error.message : 'Mammoth không đọc được tài liệu.') })
    return () => { active = false }
  }, [mode, source.data])

  const activeQuery = mode === 'structured' ? structured : mode === 'libreoffice' ? libreOffice : source
  const warnings = useMemo(() => mode === 'structured' ? structured.data?.warnings ?? [] : mode === 'mammoth' ? mammothWarnings : [], [mammothWarnings, mode, structured.data?.warnings])
  const busy = activeQuery.isLoading
    || (mode === 'docx-preview' && !clientError && (isRendering || !source.data))
    || (mode === 'mammoth' && Boolean(source.data) && !mammothHtml && !clientError && !source.isError)

  return <Modal open={open} onCancel={onClose} footer={null} closable={false} centered={false} width="calc(100% - 48px)" rootClassName="docx-submission-preview-modal" styles={{ wrapper: { height: '100%' }, container: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }, body: { height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden', padding: 0, flex: 1 } }}>
    <section className="docx-submission-preview">
      <header><div><FileTextOutlined /><div><h2>{fileName}</h2><p>So sánh bốn cách hiển thị cùng một file DOCX hỗn hợp.</p></div></div><button type="button" onClick={onClose}>Đóng</button></header>
      <nav aria-label="Chế độ xem DOCX">{modes.map((item) => <button type="button" key={item.value} className={mode === item.value ? 'is-active' : ''} onClick={() => setMode(item.value)}><strong>{item.label}</strong><small>{item.detail}</small></button>)}</nav>
      {structured.data && <div className="docx-submission-preview__stats"><span>{structured.data.stats.paragraphs} đoạn</span><span>{structured.data.stats.tables} bảng · {structured.data.stats.tableDataRows} dòng</span><span>{structured.data.stats.equations} công thức</span><span>{structured.data.stats.images} ảnh</span><span>{structured.data.stats.processingMilliseconds} ms</span></div>}
      {warnings.length > 0 && <div className="docx-submission-preview__warnings"><WarningOutlined /> {warnings.slice(0, 3).join(' · ')}</div>}
      <div className={`docx-submission-preview__body ${mode === 'libreoffice' || mode === 'mammoth' ? 'is-iframe' : 'is-document'}`}>
        {busy && <div className="docx-submission-preview__state"><Spin /><p>Đang xử lý DOCX…</p></div>}
        {(activeQuery.isError || clientError) && <ErrorState detail={clientError} onRetry={() => { setClientError(undefined); void activeQuery.refetch() }} />}
        {!busy && !activeQuery.isError && !clientError && mode === 'structured' && <div className="docx-submission-preview__scroll-region"><div className="docx-submission-preview__structured">{structured.data?.blocks.map((block, index) => <BlockErrorBoundary key={index}><StructuredBlock block={block} /></BlockErrorBoundary>)}</div></div>}
        {!busy && !activeQuery.isError && mode === 'libreoffice' && libreOfficeUrl && <iframe title="DOCX qua LibreOffice" sandbox="allow-same-origin" src={libreOfficeUrl} />}
        {mode === 'docx-preview' && !source.isError && <div className="docx-submission-preview__direct" hidden={busy || Boolean(clientError)}><div className="docx-submission-preview__direct-styles" ref={setStyleHost} /><div className="docx-submission-preview__direct-document" ref={setDocumentHost} /></div>}
        {!busy && !source.isError && mode === 'mammoth' && mammothUrl && <iframe title="DOCX qua Mammoth" sandbox="allow-same-origin" src={mammothUrl} />}
      </div>
    </section>
  </Modal>
}
