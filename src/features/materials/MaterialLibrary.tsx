import { useRef, useState } from 'react'
import type { DragEvent, HTMLAttributes } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Alert, Button, Dropdown, Empty, Input, Modal, Pagination, Progress, Select, Spin } from 'antd'
import { FileTextFilled, FolderFilled, LinkOutlined, MoreOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons'
import { MaterialRepositoryHeader } from '@/features/assignments/components/teacher/bank/MaterialRepositoryHeader'
import { CreateFolderModal } from '@/features/assignments/components/teacher/bank/CreateFolderModal'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { MaterialBrowser } from './MaterialBrowser'
import { materialsApi, materialFormats, previewKind } from './materials.api'
import { uploadMaterialFiles } from './utils/materialUpload'
import { MaterialViewer } from './components/viewer/MaterialViewer'
import { MaterialThumbnail } from './components/MaterialThumbnail'
import type { LearningMaterial, MaterialFolder, MaterialUploadProgress } from './materials.api'
import './materials.css'

type MoveItem = { kind: 'folder' | 'file'; id: string; name: string; parentId: string | null }
const ROOT = '__root__'
const FOLDER_PARAM = 'materialFolderId'
const sizeLabel = (size: number) => size >= 1048576 ? (size / 1048576).toFixed(1) + ' MB' : Math.ceil(size / 1024) + ' KB'

interface MaterialLibraryProps {
  activeTab?: 'materials' | 'assignments'
  onTabChange?: (tab: 'materials' | 'assignments') => void
}

export function MaterialLibrary({ activeTab = 'materials', onTabChange }: MaterialLibraryProps = {}) {
  const client = useQueryClient()
  // The open folder lives in the URL, so the browser's Back button returns to the main library.
  const [searchParams, setSearchParams] = useSearchParams()
  const folderId = searchParams.get(FOLDER_PARAM) || null
  const [mode, setMode] = useState<'grid' | 'list'>('grid')
  const [kind, setKind] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const [error, setError] = useState('')
  // Search, filter and page belong to one folder: reset them whenever the folder changes
  // (including through the browser's Back/Forward buttons).
  const [seenFolderId, setSeenFolderId] = useState(folderId)
  if (seenFolderId !== folderId) {
    setSeenFolderId(folderId); setKind(''); setSearch(''); setPage(1); setError('')
  }
  const [upload, setUpload] = useState(false)
  const [progress, setProgress] = useState<MaterialUploadProgress | null>(null)
  const [folderEdit, setFolderEdit] = useState<MaterialFolder | 'new' | null>(null)
  const [rename, setRename] = useState<LearningMaterial | null>(null)
  const [name, setName] = useState('')
  const [remove, setRemove] = useState<MoveItem | null>(null)
  const [moving, setMoving] = useState<MoveItem | null>(null)
  const [destination, setDestination] = useState<string | null>(null)
  const [detail, setDetail] = useState<LearningMaterial | null>(null)
  const [previewing, setPreviewing] = useState<LearningMaterial | null>(null)
  /** Images, videos and PDFs open in the viewer; other files show their details with a download button. */
  const openFile = (file: LearningMaterial) => previewKind(file) ? setPreviewing(file) : setDetail(file)
  const dragging = useRef<MoveItem | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const query = useQuery({
    queryKey: ['learning-materials', 'library-folders', folderId, kind, search, page],
    queryFn: () => materialsApi.library(folderId, kind, search, page),
  })
  const folders = query.data?.folders || []
  const files = query.data?.files.items || []
  const currentFolder = folders.find(folder => folder.folderId === folderId) || null
  const children = folders.filter(folder => folder.parentFolderId === folderId)
  const parents = (id: string | null) => {
    const result: MaterialFolder[] = [], seen = new Set<string>()
    while (id && !seen.has(id)) {
      seen.add(id)
      const folder = folders.find(item => item.folderId === id)
      if (!folder) break
      result.unshift(folder)
      id = folder.parentFolderId
    }
    return result
  }
  const isDescendant = (id: string, ancestor: string) => parents(id).some(folder => folder.folderId === ancestor)
  const navigate = (id: string | null) => {
    if (id === folderId) return
    setSearchParams(previous => {
      const next = new URLSearchParams(previous)
      if (id) next.set(FOLDER_PARAM, id)
      else next.delete(FOLDER_PARAM)
      return next
    })
  }
  const refresh = () => client.invalidateQueries({ queryKey: ['learning-materials'] })
  const run = async (action: () => Promise<unknown>, mutate = true) => {
    if (writing.current) return false
    writing.current = true; setBusy(true); setError('')
    try { await action(); if (mutate) await refresh(); return true }
    catch (cause) { setError(getApiErrorMessage(cause, 'Không thể cập nhật kho tài liệu. Vui lòng thử lại.')); return false }
    finally { writing.current = false; setBusy(false); setProgress(null) }
  }
  const moveItem = async (item: MoveItem, target: string | null) => {
    if (item.parentId === target) return true
    if (item.kind === 'folder' && target && isDescendant(target, item.id)) {
      setError('Không thể chuyển thư mục vào chính nó hoặc thư mục con.'); return false
    }
    return run(() => item.kind === 'folder' ? materialsApi.updateFolder(item.id, item.name, target) : materialsApi.moveFile(item.id, target))
  }
  /** Dropped files are filed into their group by type; one bad file does not stop the rest. */
  const uploadDropped = (dropped: File[], target: string | null) => {
    void run(async () => {
      const result = await uploadMaterialFiles(dropped, {
        folderId: target || undefined, onProgress: setProgress,
        describeError: cause => getApiErrorMessage(cause, 'Tải lên thất bại.'),
      })
      if (result.failed.length) {
        if (result.uploaded.length) await refresh()
        throw new Error((result.uploaded.length ? `Đã tải ${result.uploaded.length}/${dropped.length} file. ` : '')
          + result.failed.map(item => item.fileName + ': ' + item.reason).join(' · '))
      }
    })
  }
  const targetProps = (id: string | null): HTMLAttributes<HTMLDivElement> => ({
    'data-drop-folder': id || ROOT,
    className: dropTarget === (id || ROOT) ? 'material-library-drop-active' : undefined,
    onDragOver: event => { if (!busy) { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = dragging.current ? 'move' : 'copy'; setDropTarget(id || ROOT) } },
    onDragLeave: event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null) },
    onDrop: event => {
      event.preventDefault(); event.stopPropagation(); setDropTarget(null)
      if (busy) return
      const item = dragging.current
      dragging.current = null
      if (item) void moveItem(item, id)
      else if (event.dataTransfer.files.length) uploadDropped(Array.from(event.dataTransfer.files), id)
    },
  } as HTMLAttributes<HTMLDivElement>)
  const sourceProps = (item: MoveItem) => ({
    draggable: !busy,
    onDragStart: (event: DragEvent<HTMLElement>) => { event.stopPropagation(); dragging.current = item; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-tuteclass-material', JSON.stringify(item)) },
    onDragEnd: () => { dragging.current = null; setDropTarget(null) },
  })
  const folderItem = (folder: MaterialFolder): MoveItem => ({ kind: 'folder', id: folder.folderId, name: folder.name, parentId: folder.parentFolderId })
  const fileItem = (file: LearningMaterial): MoveItem => ({ kind: 'file', id: file.materialId, name: file.title, parentId: file.folderId || null })
  const openMove = (item: MoveItem) => { setMoving(item); setDestination(item.parentId) }
  const folderMenu = (folder: MaterialFolder) => [
    { key: 'open', label: 'Mở thư mục', onClick: () => navigate(folder.folderId) },
    { key: 'rename', label: 'Đổi tên', disabled: busy, onClick: () => setFolderEdit(folder) },
    { key: 'move', label: 'Di chuyển', disabled: busy, onClick: () => openMove(folderItem(folder)) },
    { key: 'delete', label: 'Xóa thư mục', danger: true, disabled: busy, onClick: () => setRemove(folderItem(folder)) },
  ]
  const fileMenu = (file: LearningMaterial) => [
    ...(previewKind(file) ? [{ key: 'preview', label: 'Xem', onClick: () => setPreviewing(file) }] : []),
    { key: 'detail', label: 'Xem chi tiết', onClick: () => setDetail(file) },
    { key: 'save', label: file.kind === 'links' ? 'Mở liên kết' : 'Tải về', disabled: busy, onClick: () => {
      if (file.kind === 'links' && file.link) window.open(file.link, '_blank', 'noopener,noreferrer')
      else void run(() => materialsApi.download(file), false)
    } },
    { key: 'rename', label: 'Đổi tên', disabled: busy, onClick: () => { setRename(file); setName(file.title) } },
    { key: 'move', label: 'Di chuyển', disabled: busy, onClick: () => openMove(fileItem(file)) },
    { key: 'delete', label: 'Xóa tài liệu', danger: true, disabled: busy, onClick: () => setRemove(fileItem(file)) },
  ]

  const libraryBreadcrumbs = parents(folderId).map(f => ({ id: f.folderId, name: f.name }))

  return <div className="materials-repository-page material-library">
    <MaterialRepositoryHeader title="Kho Tài liệu" rootTitle="Kho Tài liệu" subtitle="Sắp xếp tài liệu của bạn vào thư mục. Kéo thả để di chuyển hoặc thêm file."
      currentFolder={currentFolder} folderLoading={!!folderId && query.isPending} pending={busy}
      breadcrumbs={libraryBreadcrumbs}
      onNavigateBreadcrumb={navigate}
      onBackToRoot={() => navigate(null)}
      parentDropProps={targetProps(currentFolder?.parentFolderId || null)}
      activeTab={activeTab} onTabChange={folderId ? undefined : onTabChange}
      onCreateFolderClick={() => setFolderEdit('new')}
      viewMode={mode} onViewModeChange={setMode} hideFolderTitle hideBackButton
      actionsFooter={<div className="material-library-toolbar">
      {folderId && <>
        <Input.Search key={folderId} aria-label="Tìm trong thư mục" placeholder="Tìm tài liệu trong thư mục…" allowClear onSearch={value => { setSearch(value); setPage(1) }} />
        <Select aria-label="Lọc loại tài liệu" value={kind} onChange={value => { setKind(value); setPage(1) }} options={[
          { value: '', label: 'Tất cả' }, { value: 'media', label: 'Ảnh & video' }, { value: 'docs', label: 'Tài liệu' }, { value: 'links', label: 'Link' },
        ]} />
      </>}
      <Button type="primary" icon={<UploadOutlined aria-hidden="true" />} disabled={busy} onClick={() => setUpload(true)}>Thêm tài liệu</Button>
    </div>} />
    {(error || query.isError) && <Alert type="error" showIcon title={error || getApiErrorMessage(query.error, 'Không tải được kho tài liệu.')}
      action={<Button onClick={() => void query.refetch()}>Tải lại</Button>} />}
    {progress && <div role="status"><small>Đang tải {progress.index}/{progress.total} · {progress.fileName}</small><Progress percent={Math.min(100, progress.percent)} status="active" /></div>}
    <div {...targetProps(folderId)}>
      <div className="material-bank-layout"><main className="material-bank-content">
        {query.isPending ? <Spin /> : !query.isError && <>
          <section className="material-folders-section">
            <h2 className="material-repo-section-title">Thư mục</h2>
            {children.length ? <div className="material-folders-grid">
              {children.map(folder => <div key={folder.folderId} {...targetProps(folder.folderId)}>
                <div className="material-folder-card" {...sourceProps(folderItem(folder))} role="button" tabIndex={0}
                  aria-label={'Mở thư mục ' + folder.name} onClick={event => { if (event.currentTarget.contains(event.target as Node)) navigate(folder.folderId) }}
                  onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); navigate(folder.folderId) } }}>
                  <div className="material-folder-card__icon-wrap"><FolderFilled className="material-folder-card__folder-icon" /></div>
                  <div className="material-folder-card__content"><h4 className="material-folder-card__title">{folder.name}</h4></div>
                  <Dropdown menu={{ items: folderMenu(folder) }} trigger={['click']}>
                    <button type="button" className="material-folder-card__more-btn" aria-label={'Thao tác thư mục ' + folder.name} onClick={event => event.stopPropagation()}><MoreOutlined /></button>
                  </Dropdown>
                </div>
              </div>)}
            </div> : <p className="material-library-hint">Chưa có thư mục. Bấm “Tạo thư mục” để sắp xếp tài liệu.</p>}
          </section>
          <section className="material-files-section">
            <h2 className="material-repo-section-title">{currentFolder ? 'Tài liệu trong ' + currentFolder.name : 'Tài liệu ở thư mục gốc'}</h2>
            <div className={mode === 'grid' ? 'material-files-grid' : 'material-files-list'}>
              {files.map(file => <article key={file.materialId} {...sourceProps(fileItem(file))}
                className={mode === 'grid' ? 'material-file-card' : 'material-file-row'} tabIndex={0} role="button" aria-label={(previewKind(file) ? 'Xem ' : 'Chi tiết ') + file.title}
                onClick={event => { if (event.currentTarget.contains(event.target as Node)) openFile(file) }} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openFile(file) } }}>
                {mode === 'grid' && <div className="material-file-card__preview-frame">
                  <MaterialThumbnail material={file} fallback={<>
                    {file.kind === 'media' ? <PictureOutlined /> : file.kind === 'links' ? <LinkOutlined /> : <FileTextFilled />}
                    <span>{file.kind === 'links' ? 'LINK' : file.fileName?.split('.').pop()?.toUpperCase()}</span>
                  </>} />
                </div>}
                <div className={mode === 'grid' ? 'material-file-card__footer' : 'material-library-row-content'}>
                  <div className="material-file-card__badge"><FileTextFilled /></div>
                  <div className="material-file-card__meta">
                    <h5 className="material-file-card__title" title={file.title}>{file.title}</h5>
                    <div className="material-file-card__subinfo">{new Date(file.createdAt).toLocaleDateString('vi-VN')}{file.kind !== 'links' && ' · ' + sizeLabel(file.fileSize)}</div>
                  </div>
                  <Dropdown menu={{ items: fileMenu(file) }} trigger={['click']}>
                    <button type="button" className="material-file-card__more-btn" aria-label={'Thao tác tài liệu ' + file.title} onClick={event => event.stopPropagation()}><MoreOutlined /></button>
                  </Dropdown>
                </div>
              </article>)}
            </div>
            {!files.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={search ? 'Không tìm thấy tài liệu phù hợp.' : 'Thả file vào đây hoặc chọn “Thêm tài liệu”.'} />}
            <Pagination current={page} total={query.data?.files.totalCount || 0} pageSize={20} showSizeChanger={false} hideOnSinglePage onChange={setPage} />
          </section>
        </>}
      </main></div>
    </div>
    {folderEdit && <CreateFolderModal key={folderEdit === 'new' ? 'new' : folderEdit.folderId} open pending={busy}
      title={folderEdit === 'new' ? 'Tạo thư mục mới' : 'Đổi tên thư mục'} initialName={folderEdit === 'new' ? '' : folderEdit.name}
      submitLabel={folderEdit === 'new' ? 'Tạo thư mục' : 'Lưu tên'}
      onClose={() => setFolderEdit(null)} onSubmit={value => run(() => folderEdit === 'new'
        ? materialsApi.createFolder(value, folderId) : materialsApi.updateFolder(folderEdit.folderId, value, folderEdit.parentFolderId))} />}
    <Modal centered title={'Thêm tài liệu vào ' + (currentFolder?.name || 'thư mục gốc')} open={upload} footer={null} onCancel={() => setUpload(false)} destroyOnHidden>
      {upload && <MaterialBrowser canManage uploadOnly folderId={folderId || undefined} onUploaded={() => setUpload(false)} />}
    </Modal>
    <Modal centered title="Đổi tên tài liệu" open={!!rename} confirmLoading={busy} onCancel={() => { if (!busy) setRename(null) }} okText="Lưu" cancelText="Hủy"
      okButtonProps={{ disabled: !name.trim() }} onOk={async () => { if (rename && await run(() => materialsApi.rename(rename.materialId, name))) setRename(null) }}>
      <Input aria-label="Tên tài liệu mới" maxLength={255} value={name} onChange={event => setName(event.target.value)} />
      {error && <Alert type="error" title={error} />}
    </Modal>
    <Modal centered title={'Di chuyển ' + (moving?.name || '')} open={!!moving} confirmLoading={busy} onCancel={() => { if (!busy) setMoving(null) }} okText="Di chuyển" cancelText="Hủy"
      okButtonProps={{ disabled: destination === moving?.parentId }} onOk={async () => { if (moving && await moveItem(moving, destination)) setMoving(null) }}>
      <Select aria-label="Thư mục đích" style={{ width: '100%' }} value={destination || ROOT} onChange={value => setDestination(value === ROOT ? null : value)}
        options={[{ value: ROOT, label: 'Tất cả tài liệu (thư mục gốc)' }, ...folders.filter(folder => moving?.kind !== 'folder' || !isDescendant(folder.folderId, moving.id))
          .map(folder => ({ value: folder.folderId, label: parents(folder.folderId).map(item => item.name).join(' / ') }))]} />
      {error && <Alert type="error" title={error} />}
    </Modal>
    <Modal centered title={'Xóa ' + (remove?.name || '') + '?'} open={!!remove} confirmLoading={busy} onCancel={() => { if (!busy) setRemove(null) }} okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}
      onOk={async () => { if (remove && await run(() => remove.kind === 'folder' ? materialsApi.deleteFolder(remove.id) : materialsApi.remove(remove.id))) { setRemove(null); setPage(1) } }}>
      <p>{remove?.kind === 'folder' ? 'Chỉ xóa thư mục. File và thư mục con được đưa lên thư mục cha; tài liệu trong buổi học được giữ nguyên.' : 'Chỉ xóa khỏi kho khi tài liệu không còn được sử dụng trong buổi học.'}</p>
      {error && <Alert type="error" title={error} />}
    </Modal>
    <MaterialViewer material={previewing} onClose={() => setPreviewing(null)} />
    <Modal centered title={detail?.title} open={!!detail} onCancel={() => setDetail(null)} footer={null}>
      {detail && <><p>{detail.fileName || detail.link}</p><p>{materialFormats[detail.kind].label}{detail.kind !== 'links' && ' · ' + sizeLabel(detail.fileSize)}</p>
        {detail.kind === 'links' ? <Button href={detail.link || undefined} target="_blank" rel="noopener noreferrer">Mở liên kết</Button> :
          <>{previewKind(detail) && <Button type="primary" onClick={() => { setPreviewing(detail); setDetail(null) }}>Xem</Button>}{' '}
          <Button disabled={busy} onClick={() => void run(() => materialsApi.download(detail), false)}>Tải về</Button></>}
        {error && <Alert type="error" title={error} />}</>}
    </Modal>
  </div>
}
