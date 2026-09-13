import { lazy, Suspense, useEffect, useRef, useState } from 'react'

const AssignmentPdfViewer = lazy(() => import('./AssignmentPdfViewer').then((module) => ({ default: module.AssignmentPdfViewer })))

interface Props { url: string | null; collapsed: boolean; onToggle: () => void }

export function AssignmentSourceDocument({ url, collapsed, onToggle }: Props) {
  const [localUrl, setLocalUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const source = localUrl ?? url
  useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl) }, [localUrl])
  return <aside className={`assignment-source${collapsed ? ' is-collapsed' : ''}`} aria-label="Đề gốc">
    <header>
      {!collapsed && <strong>Đề gốc</strong>}
      <button type="button" onClick={onToggle} aria-label={collapsed ? 'Mở đề gốc' : 'Thu gọn đề gốc'}>{collapsed ? '→' : '←'}</button>
    </header>
    {!collapsed && <>
      <div className="assignment-source__actions">
        <button type="button" onClick={() => input.current?.click()}>Chọn PDF từ máy</button>
        {source && <a href={source} target="_blank" rel="noreferrer">Mở riêng ↗</a>}
        <input ref={input} type="file" accept="application/pdf,.pdf" aria-label="Chọn PDF đề gốc" hidden onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) { setError('Vui lòng chọn tài liệu PDF.'); return }
          setError(''); setLocalUrl(URL.createObjectURL(file))
        }} />
      </div>
      {error && <p role="alert">{error}</p>}
      {source ? <Suspense fallback={<p role="status">Đang tải đề gốc…</p>}><AssignmentPdfViewer key={source} url={source} /></Suspense> : <p>Chưa có tài liệu gốc. Chọn PDF từ máy để đối chiếu.</p>}
    </>}
  </aside>
}
