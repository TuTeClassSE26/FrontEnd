import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Empty, Input, Modal, Pagination, Popconfirm, Progress, Spin, Tree } from 'antd'
import type { DataNode } from 'antd/es/tree'
import { AppstoreOutlined, DeleteOutlined, DownloadOutlined, FileOutlined, FolderFilled, FolderOpenOutlined, LinkOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { materialFilterLabels, materialFormats, materialsApi, previewKind, uploadAccept, uploadHint } from './materials.api'
import { uploadMaterialFiles } from './utils/materialUpload'
import { MaterialViewer } from './components/viewer/MaterialViewer'
import type { LearningMaterial, MaterialFilter, MaterialFolder, MaterialUploadProgress } from './materials.api'
import './materials.css'

interface Props {
  sessionId?: string
  canManage: boolean
  onChoose?: (material: LearningMaterial) => Promise<void>
  excludedIds?: string[]
  initialKind?: MaterialFilter
  folderId?: string
  uploadOnly?: boolean
  onUploaded?: () => void
}
function MaterialName({ item, withMeta }: { item: LearningMaterial; withMeta: boolean }) {
  const size = item.fileSize >= 1048576 ? (item.fileSize / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.ceil(item.fileSize / 1024)) + ' KB'
  return <>
    <span>{item.title}</span>
    {withMeta && <span className="learning-materials__metadata">
      <span className="learning-materials__format">{item.kind === 'links' ? 'LINK' : (item.fileName?.split('.').pop()?.toUpperCase() || materialFormats[item.kind].label)}</span>
      <span>{item.kind === 'links' ? 'Liên kết đính kèm' : item.fileSize > 0 ? size : 'Tệp đính kèm'}</span>
    </span>}
  </>
}
export function MaterialBrowser({ sessionId, canManage, onChoose, excludedIds = [], initialKind = 'all', folderId, uploadOnly = false, onUploaded }: Props) {
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState<MaterialFilter>(initialKind)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<MaterialUploadProgress | null>(null)
  const [picker, setPicker] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [renaming, setRenaming] = useState<LearningMaterial | null>(null)
  const [previewing, setPreviewing] = useState<LearningMaterial | null>(null)
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [expandedFolders, setExpandedFolders] = useState<React.Key[]>(['root'])
  const query = useQuery({
    enabled: !uploadOnly,
    queryKey: ['learning-materials', sessionId || (onChoose ? 'picker' : 'library'), kind, search, page, selectedFolder],
    queryFn: async () => {
      if (sessionId) return { items: await materialsApi.session(sessionId), totalCount: 0, folders: [] as MaterialFolder[] }
      if (onChoose) {
        const library = await materialsApi.library(selectedFolder, kind === 'all' ? '' : kind, search, page)
        return { ...library.files, folders: library.folders }
      }
      return { ...await materialsApi.list(kind, search, page), folders: [] as MaterialFolder[] }
    },
  })
  const folders = query.data?.folders ?? []
  const folderNodes = (parent: string | null, ancestors = new Set<string>()): DataNode[] =>
    folders.filter(folder => folder.parentFolderId === parent && !ancestors.has(folder.folderId)).map(folder => ({
      key: folder.folderId, title: folder.name, icon: <FolderFilled className="material-picker-folder-icon" />,
      children: folderNodes(folder.folderId, new Set([...ancestors, folder.folderId])),
    }))
  const items = (query.data?.items || []).filter(item => kind === 'all' || item.kind === kind)
  const refresh = () => client.invalidateQueries({ queryKey: ['learning-materials'] })
  const run = async (action: () => Promise<unknown>, mutation = true) => {
    if (busy) return
    setBusy(true); setError(null)
    try { await action(); if (mutation) await refresh() }
    catch (err) { setError(getApiErrorMessage(err, 'Không thể xử lý tài liệu. Vui lòng thử lại.')) }
    finally { setBusy(false); setProgress(null) }
  }
  const upload = async (files: File[]) => {
    if (!files.length || !canManage || busy) return
    setBusy(true); setError(null)
    try {
      const result = await uploadMaterialFiles(files, {
        sessionId, folderId, onProgress: setProgress,
        describeError: cause => getApiErrorMessage(cause, 'Tải lên thất bại.'),
      })
      if (result.uploaded.length) { await refresh(); onUploaded?.() }
      if (result.failed.length) {
        setError((result.uploaded.length ? `Đã tải ${result.uploaded.length}/${files.length} file. ` : '')
          + result.failed.map(item => item.fileName + ': ' + item.reason).join(' · '))
      }
    } finally { setBusy(false); setProgress(null) }
  }
  const icons = { all: <AppstoreOutlined />, media: <PictureOutlined />, docs: <FileOutlined />, links: <LinkOutlined aria-hidden="true" /> }
  return <div className={'learning-materials' + (sessionId ? ' learning-materials--session' : '')}>
    {!uploadOnly && <div className="sd-mat-filters" role="group" aria-label="Lọc loại tài liệu">
      {(Object.keys(materialFilterLabels) as MaterialFilter[]).map(value => <button type="button" key={value}
        className={'sd-mat-btn' + (kind === value ? ' active' : '')} aria-pressed={kind === value} disabled={busy}
        onClick={() => { setKind(value); setPage(1); setError(null) }}>
        <span className="sd-mat-circle" aria-hidden="true">{icons[value]}</span><span>{materialFilterLabels[value]}</span>
      </button>)}
    </div>}
    {!sessionId && !uploadOnly && <Input.Search aria-label="Tìm tài liệu" placeholder="Tìm theo tên tài liệu…" allowClear
      onSearch={value => { setSearch(value); setPage(1) }} />}
    {onChoose && <nav className="material-picker-tree" aria-label="Thư mục trong kho tài liệu">
      <Tree blockNode showIcon disabled={busy} selectedKeys={[selectedFolder ?? 'root']}
        expandedKeys={expandedFolders} onExpand={keys => setExpandedFolders(keys)}
        treeData={[{ key: 'root', title: 'Kho tài liệu', icon: <FolderFilled className="material-picker-folder-icon" />, children: folderNodes(null) }]}
        onSelect={keys => { if (keys.length) { setSelectedFolder(keys[0] === 'root' ? null : String(keys[0])); setPage(1) } }} />
      <p className="material-picker-location">{selectedFolder ? folders.find(folder => folder.folderId === selectedFolder)?.name : 'Thư mục gốc'} · {materialFilterLabels[kind]}</p>
    </nav>}
    {(error || query.isError) && <Alert type="error" showIcon title={error || getApiErrorMessage(query.error, 'Không tải được tài liệu.')}
      action={query.isError ? <Button onClick={() => void query.refetch()}>Thử lại</Button> : undefined} />}
    {!uploadOnly && (query.isPending ? <div className="learning-materials__loading"><Spin /></div> : !query.isError && <>
      {!items.length ? (sessionId ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có tài liệu phù hợp." />) :
        <div className="learning-materials__list">
          {items.map(item => <article className="learning-materials__row" key={item.materialId}>
            {sessionId && <span className={'learning-materials__file-icon learning-materials__file-icon--' + item.kind} aria-hidden="true">{icons[item.kind]}</span>}
            <div className="learning-materials__name" title={item.title}>
              {!onChoose && previewKind(item) ? <button type="button" className="learning-materials__open" aria-label={'Xem ' + item.title} onClick={() => setPreviewing(item)}>
                <MaterialName item={item} withMeta={!!sessionId} />
              </button> : <MaterialName item={item} withMeta={!!sessionId} />}
            </div>
            <div className="learning-materials__actions">
              {onChoose ? <Button size="small" disabled={busy || excludedIds.includes(item.materialId)}
                onClick={() => void run(() => onChoose(item))}>{excludedIds.includes(item.materialId) ? 'Đã thêm' : 'Chọn'}</Button> :
                item.kind === 'links' ? <Button size="small" icon={<LinkOutlined aria-hidden="true" />} href={item.link || undefined} target="_blank" rel="noopener noreferrer">Mở</Button> :
                <Button size="small" icon={<DownloadOutlined aria-hidden="true" />} disabled={busy} aria-label={'Tải về ' + item.title} onClick={() => void run(() => materialsApi.download(item), false)}>Tải về</Button>}
              {canManage && !sessionId && <Button size="small" disabled={busy} onClick={() => { setRenaming(item); setTitle(item.title) }}>Đổi tên</Button>}
              {canManage && <Popconfirm title={sessionId ? 'Gỡ tài liệu khỏi buổi học?' : 'Xóa tài liệu khỏi kho?'}
                description={sessionId ? 'File vẫn được giữ trong kho Tài liệu.' : 'Chỉ xóa được tài liệu không còn gắn với buổi học.'}
                okText={sessionId ? 'Gỡ' : 'Xóa'} cancelText="Hủy"
                onConfirm={() => run(() => sessionId ? materialsApi.detach(sessionId, item.materialId) : materialsApi.remove(item.materialId))}>
                <Button size="small" danger icon={<DeleteOutlined aria-hidden="true" />} disabled={busy} aria-label={'Xóa ' + item.title}>Xóa</Button>
              </Popconfirm>}
            </div>
          </article>)}
        </div>}
      {!sessionId && <Pagination current={page} pageSize={20} total={query.data?.totalCount || 0} hideOnSinglePage showSizeChanger={false} onChange={setPage} />}
    </>)}
    {canManage && <div className="learning-materials__upload"
      onDragOver={event => { event.preventDefault() }}
      onDrop={event => { event.preventDefault(); void upload(Array.from(event.dataTransfer.files)) }}>
      <input ref={input} type="file" hidden multiple accept={uploadAccept} aria-label="Chọn file tài liệu" disabled={busy}
        onChange={event => { const chosen = Array.from(event.target.files ?? []); event.target.value = ''; void upload(chosen) }} />
      <div className="learning-materials__upload-actions">
        <Button type="primary" icon={<UploadOutlined aria-hidden="true" />} disabled={busy} onClick={() => input.current?.click()}>Tải lên file</Button>
        <Button icon={<LinkOutlined aria-hidden="true" />} disabled={busy} onClick={() => { setTitle(''); setUrl(''); setLinkOpen(true) }}>Thêm link</Button>
        {sessionId && <Button icon={<FolderOpenOutlined aria-hidden="true" />} disabled={busy} onClick={() => setPicker(true)}>Chọn từ kho</Button>}
      </div>
      <small>{uploadHint}</small>
      <small>Kéo thả một hoặc nhiều file vào đây, hệ thống tự xếp vào Ảnh & video hoặc Tài liệu.</small>
      {progress && <div className="learning-materials__progress" role="status">
        <small>Đang tải {progress.index}/{progress.total} · {progress.fileName}{progress.percent >= 100 ? ' · đang lưu…' : ''}</small>
        <Progress percent={Math.min(100, progress.percent)} status="active" />
      </div>}
    </div>}
    <MaterialViewer material={previewing} onClose={() => setPreviewing(null)} />
    <Modal centered title="Chọn tài liệu từ kho" open={picker} footer={null} onCancel={() => setPicker(false)} destroyOnHidden>
      {picker && sessionId && <MaterialBrowser initialKind={kind} canManage={false} excludedIds={query.data?.items.map(item => item.materialId)}
        onChoose={async item => { await materialsApi.attach(sessionId, item.materialId); await refresh() }} />}
    </Modal>
    <Modal centered title="Thêm link" open={linkOpen} confirmLoading={busy} onCancel={() => { if (!busy) setLinkOpen(false) }}
      okText="Thêm" cancelText="Hủy" okButtonProps={{ disabled: !title.trim() || !(url.trim().startsWith('https://') || url.trim().startsWith('http://')) }}
      onOk={() => void run(async () => { await materialsApi.link(title, url, sessionId, folderId); setLinkOpen(false); onUploaded?.() })}>
      <Input aria-label="Tên liên kết" placeholder="Tên liên kết" maxLength={255} value={title} onChange={event => setTitle(event.target.value)} />
      <Input aria-label="Đường dẫn" placeholder="https://…" maxLength={500} value={url} onChange={event => setUrl(event.target.value)} />
      {error && <Alert type="error" title={error} />}
    </Modal>
    <Modal centered title="Đổi tên tài liệu" open={!!renaming} confirmLoading={busy} onCancel={() => { if (!busy) setRenaming(null) }}
      okText="Lưu" cancelText="Hủy" okButtonProps={{ disabled: !title.trim() }}
      onOk={() => void run(async () => { if (renaming) { await materialsApi.rename(renaming.materialId, title); setRenaming(null) } })}>
      <Input aria-label="Tên tài liệu" maxLength={255} value={title} onChange={event => setTitle(event.target.value)} />
      {error && <Alert type="error" title={error} />}
    </Modal>
  </div>
}


