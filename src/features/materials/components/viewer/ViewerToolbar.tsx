import { useEffect, useState } from 'react'
import { Dropdown, Tooltip } from 'antd'
import {
  CloseOutlined, DownloadOutlined, FileImageOutlined, FilePdfOutlined, FullscreenExitOutlined, FullscreenOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined, MinusOutlined, PlayCircleOutlined, PlusOutlined, PrinterOutlined,
} from '@ant-design/icons'
import type { MaterialPreviewKind } from '../../materials.api'

export const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]

export function nextZoom(current: number, direction: 1 | -1) {
  const steps = direction > 0 ? ZOOM_STEPS : [...ZOOM_STEPS].reverse()
  return steps.find(step => direction > 0 ? step > current + 0.001 : step < current - 0.001) ?? current
}

function ToolButton({ label, icon, onClick, disabled, pressed }: { label: string; icon: React.ReactNode; onClick: () => void; disabled?: boolean; pressed?: boolean }) {
  return <Tooltip title={label} placement="bottom">
    <button type="button" className="material-viewer__tool" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>{icon}</button>
  </Tooltip>
}

interface ViewerToolbarProps {
  name: string
  kind: MaterialPreviewKind
  page: number
  pageCount: number
  onGoTo: (page: number) => void
  zoom: number
  canZoom: boolean
  onZoom: (zoom: number | 'fit') => void
  fitLabel: string
  thumbnails: boolean | null
  onToggleThumbnails: () => void
  fullscreen: boolean
  onToggleFullscreen: () => void
  onDownload: () => void
  downloading: boolean
  onPrint: (() => void) | null
  onClose: () => void
}

export function ViewerToolbar(props: ViewerToolbarProps) {
  const { name, kind, page, pageCount, zoom, canZoom } = props
  const [pageText, setPageText] = useState(String(page))
  useEffect(() => setPageText(String(page)), [page])
  const percent = Math.round(zoom * 100)
  const icon = kind === 'pdf' ? <FilePdfOutlined /> : kind === 'image' ? <FileImageOutlined /> : <PlayCircleOutlined />

  const submitPage = () => {
    const wanted = Number.parseInt(pageText, 10)
    if (Number.isNaN(wanted)) { setPageText(String(page)); return }
    const target = Math.min(pageCount, Math.max(1, wanted))
    setPageText(String(target))
    props.onGoTo(target)
  }

  return <header className="material-viewer__bar">
    <div className="material-viewer__file">
      {props.thumbnails !== null && <ToolButton label={props.thumbnails ? 'Ẩn danh sách trang' : 'Hiện danh sách trang'}
        icon={props.thumbnails ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />} pressed={props.thumbnails} onClick={props.onToggleThumbnails} />}
      <span className={'material-viewer__file-icon material-viewer__file-icon--' + kind} aria-hidden="true">{icon}</span>
      <h2 className="material-viewer__name" title={name}>{name}</h2>
    </div>

    {(pageCount > 0 || canZoom) && <div className="material-viewer__pill" role="toolbar" aria-label="Điều khiển xem">
      {pageCount > 0 && <label className="material-viewer__paging">
        <span className="material-viewer__paging-label">Trang</span>
        <input aria-label="Trang hiện tại" inputMode="numeric" value={pageText}
          onChange={event => setPageText(event.target.value.replace(/\D/g, ''))}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); submitPage() } }}
          onBlur={submitPage} />
        <span>/ {pageCount}</span>
      </label>}
      {pageCount > 0 && canZoom && <span className="material-viewer__divider" aria-hidden="true" />}
      {canZoom && <>
        <ToolButton label="Thu nhỏ" icon={<MinusOutlined />} disabled={zoom <= ZOOM_STEPS[0] + 0.001} onClick={() => props.onZoom(nextZoom(zoom, -1))} />
        <Dropdown trigger={['click']} menu={{
          selectable: true,
          items: [{ key: 'fit', label: props.fitLabel }, ...ZOOM_STEPS.map(step => ({ key: String(step), label: Math.round(step * 100) + '%' }))],
          onClick: ({ key }) => props.onZoom(key === 'fit' ? 'fit' : Number(key)),
        }}>
          <button type="button" className="material-viewer__zoom" aria-label={`Mức thu phóng ${percent}%`}>{percent}%</button>
        </Dropdown>
        <ToolButton label="Phóng to" icon={<PlusOutlined />} disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1] - 0.001} onClick={() => props.onZoom(nextZoom(zoom, 1))} />
      </>}
    </div>}

    <div className="material-viewer__actions">
      <ToolButton label="Tải về" icon={<DownloadOutlined />} disabled={props.downloading} onClick={props.onDownload} />
      {props.onPrint && <ToolButton label="In" icon={<PrinterOutlined />} onClick={props.onPrint} />}
      <ToolButton label={props.fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'} icon={props.fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={props.onToggleFullscreen} />
      <span className="material-viewer__divider" aria-hidden="true" />
      <ToolButton label="Đóng (Esc)" icon={<CloseOutlined />} onClick={props.onClose} />
    </div>
  </header>
}
