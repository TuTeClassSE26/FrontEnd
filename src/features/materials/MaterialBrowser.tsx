import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Empty, Input, Modal, Pagination, Popconfirm, Progress, Spin, Tree } from 'antd'
import type { DataNode } from 'antd/es/tree'
import { DeleteOutlined, DownloadOutlined, FileOutlined, FolderFilled, FolderOpenOutlined, LinkOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { materialFormats, materialsApi, validateMaterialFile } from './materials.api'
import type { LearningMaterial, MaterialFolder, MaterialKind } from './materials.api'
import './materials.css'

interface Props {
  sessionId?: string
  canManage: boolean
  onChoose?: (material: LearningMaterial) => Promise<void>
  excludedIds?: string[]
  initialKind?: MaterialKind
  folderId?: string
  uploadOnly?: boolean
  onUploaded?: () => void
}
export function MaterialBrowser({ sessionId, canManage, onChoose, excludedIds = [], initialKind = 'media', folderId, uploadOnly = false, onUploaded }: Props) {
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState<MaterialKind>(initialKind)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [picker, setPicker] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [renaming, setRenaming] = useState<LearningMaterial | null>(null)
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [expandedFolders, setExpandedFolders] = useState<React.Key[]>(['root'])
  const query = useQuery({
    enabled: !uploadOnly,
    queryKey: ['learning-materials', sessionId || (onChoose ? 'picker' : 'library'), kind, search, page, selectedFolder],
    queryFn: async () => {
      if (sessionId) return { items: await materialsApi.session(sessionId), totalCount: 0, folders: [] as MaterialFolder[] }
      if (onChoose) {
        const library = await materialsApi.library(selectedFolder, kind, search, page)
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
  const items = (query.data?.items || []).filter(item => item.kind === kind)
  const refresh = () => client.invalidateQueries({ queryKey: ['learning-materials'] })
  const run = async (action: () => Promise<unknown>, mutation = true) => {
    if (busy) return
    setBusy(true); setError(null)
    try { await action(); if (mutation) await refresh() }
    catch (err) { setError(getApiErrorMessage(err, 'Không thể xử lý tài liệu. Vui lòng thử lại.')) }
    finally { setBusy(false); setProgress(null) }
  }
  const upload = (file?: File) => {
    if (!file || !canManage || busy) return
    const issue = validateMaterialFile(file, kind)
    if (issue) { setError(issue); return }
    void run(async () => {
      setProgress(0)
      await materialsApi.upload(file, kind, sessionId, setProgress, folderId)
      onUploaded?.()
    })
  }
  const icons = { media: <PictureOutlined />, docs: <FileOutlined />, links: <LinkOutlined aria-hidden="true" /> }
  return <div className={'learning-materials' + (sessionId ? ' learning-materials--session' : '')}>
    <div className="sd-mat-filters" role="group" aria-label="Loại tài liệu">
      {(Object.keys(materialFormats) as MaterialKind[]).map(value => <button type="button" key={value}
        className={'sd-mat-btn' + (kind === value ? ' active' : '')} aria-pressed={kind === value} disabled={busy}
        onClick={() => { setKind(value); setPage(1); setError(null) }}>
        <span className="sd-mat-circle" aria-hidden="true">{icons[value]}</span><span>{materialFormats[value].label}</span>
      </button>)}
    </div>
    {!sessionId && !uploadOnly && <Input.Search aria-label="Tìm tài liệu" placeholder="Tìm theo tên tài liệu…" allowClear
      onSearch={value => { setSearch(value); setPage(1) }} />}
    {onChoose && <nav className="material-picker-tree" aria-label="Thư mục trong kho tài liệu">
      <Tree blockNode showIcon disabled={busy} selectedKeys={[selectedFolder ?? 'root']}
        expandedKeys={expandedFolders} onExpand={keys => setExpandedFolders(keys)}
        treeData={[{ key: 'root', title: 'Kho tài liệu', icon: <FolderFilled className="material-picker-folder-icon" />, children: folderNodes(null) }]}
        onSelect={keys => { if (keys.length) { setSelectedFolder(keys[0] === 'root' ? null : String(keys[0])); setPage(1) } }} />
      <p className="material-picker-location">{selectedFolder ? folders.find(folder => folder.folderId === selectedFolder)?.name : 'Thư mục gốc'} · {materialFormats[kind].label}</p>
    </nav>}
    {(error || query.isError) && <Alert type="error" showIcon title={error || getApiErrorMessage(query.error, 'Không tải được tài liệu.')}
      action={query.isError ? <Button onClick={() => void query.refetch()}>Thử lại</Button> : undefined} />}
    {!uploadOnly && (query.isPending ? <div className="learning-materials__loading"><Spin /></div> : !query.isError && <>
      {!items.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} imageStyle={{ height: 28 }} className="learning-materials__empty-compact" description={sessionId ? 'Buổi học chưa có tài liệu thuộc nhóm này.' : 'Chưa có tài liệu phù hợp.'} /> :
        <div className="learning-materials__list">
          {items.map(item => <article className="learning-materials__row" key={item.materialId}>
            {sessionId && <span className={'learning-materials__file-icon learning-materials__file-icon--' + item.kind} aria-hidden="true">{icons[item.kind]}</span>}
            <div className="learning-materials__name" title={item.title}>
              <span>{item.title}</span>
              {sessionId && <div className="learning-materials__metadata">
                <span className="learning-materials__format">{item.kind === 'links' ? 'LINK' : (item.fileName?.split('.').pop()?.toUpperCase() || materialFormats[item.kind].label)}</span>
                <span>{item.kind === 'links' ? 'Liên kết đính kèm' : item.fileSize > 0 ? (item.fileSize >= 1048576 ? (item.fileSize / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.ceil(item.fileSize / 1024)) + ' KB') : 'Tệp đính kèm'}</span>
              </div>}
            </div>
            <div className="learning-materials__actions">
              {onChoose ? <Button size="small" disabled={busy || excludedIds.includes(item.materialId)}
                onClick={() => void run(() => onChoose(item))}>{excludedIds.includes(item.materialId) ? 'Đã thêm' : 'Chọn'}</Button> :
                item.kind === 'links' ? <Button size="small" icon={<LinkOutlined aria-hidden="true" />} href={item.link || undefined} target="_blank" rel="noopener noreferrer">Mở</Button> :
                <Button size="small" icon={<DownloadOutlined aria-hidden="true" />} disabled={busy} onClick={() => void run(() => materialsApi.download(item), false)}>Lưu</Button>}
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
      onDrop={event => { event.preventDefault(); if (kind !== 'links') { if (event.dataTransfer.files.length > 1) setError('Vui lòng tải từng file một.'); else upload(event.dataTransfer.files[0]) } }}>
      {kind !== 'links' ? <>
        <input ref={input} type="file" hidden accept={materialFormats[kind].accept} aria-label="Chọn file tài liệu" disabled={busy}
          onChange={event => { upload(event.target.files?.[0]); event.target.value = '' }} />
        <Button type="primary" icon={<UploadOutlined aria-hidden="true" />} disabled={busy} onClick={() => input.current?.click()}>Tải lên {kind === 'media' ? 'ảnh / video' : 'tài liệu'}</Button>
        <small>{materialFormats[kind].hint}</small>
        <small>Kéo thả file vào đây hoặc bấm để chọn.</small>
      </> : (
        <div className="learning-materials__inline-link-form">
          <Input aria-label="Tên liên kết" placeholder="Tên liên kết (không bắt buộc)" maxLength={255} value={title} disabled={busy} onChange={event => setTitle(event.target.value)} />
          <Input aria-label="Đường dẫn" placeholder="https://…" maxLength={500} value={url} disabled={busy} onChange={event => setUrl(event.target.value)} />
          <Button type="primary" icon={<LinkOutlined aria-hidden="true" />} loading={busy}
            disabled={!(url.trim().startsWith('https://') || url.trim().startsWith('http://'))}
            onClick={() => void run(async () => {
              const finalTitle = title.trim() || url.trim()
              await materialsApi.link(finalTitle, url.trim(), sessionId, folderId)
              setTitle('')
              setUrl('')
              onUploaded?.()
            })}>
            Thêm liên kết
          </Button>
        </div>
      )}
      {sessionId && kind !== 'links' && <Button icon={<FolderOpenOutlined aria-hidden="true" />} disabled={busy} onClick={() => setPicker(true)}>Chọn từ kho</Button>}
      {progress !== null && <Progress percent={Math.min(100, progress)} status="active" />}
      {progress === 100 && <small>Đang lưu tài liệu…</small>}
    </div>}
    <Modal centered title="Chọn tài liệu từ kho" open={picker} footer={null} onCancel={() => setPicker(false)} destroyOnHidden>
      {picker && sessionId && <MaterialBrowser initialKind={kind} canManage={false} excludedIds={query.data?.items.map(item => item.materialId)}
        onChoose={async item => { await materialsApi.attach(sessionId, item.materialId); await refresh() }} />}
    </Modal>
    <Modal centered title="Đổi tên tài liệu" open={!!renaming} confirmLoading={busy} onCancel={() => { if (!busy) setRenaming(null) }}
      okText="Lưu" cancelText="Hủy" okButtonProps={{ disabled: !title.trim() }}
      onOk={() => void run(async () => { if (renaming) { await materialsApi.rename(renaming.materialId, title); setRenaming(null) } })}>
      <Input aria-label="Tên tài liệu" maxLength={255} value={title} onChange={event => setTitle(event.target.value)} />
      {error && <Alert type="error" title={error} />}
    </Modal>
  </div>
}


