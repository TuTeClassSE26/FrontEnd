import { useState } from 'react'
import { Alert, Button, Input, Modal, Pagination } from 'antd'
import { CreateFolderModal } from './CreateFolderModal'
import { MaterialFileCard } from './MaterialFileCard'
import { MaterialFolderCard } from './MaterialFolderCard'
import { MaterialRepositoryHeader } from './MaterialRepositoryHeader'
import { RepositoryFolderTree } from './RepositoryFolderTree'
import { useMaterialsRepository } from '../../../hooks/bank/useMaterialsRepository'
import { assignmentDragItem, folderDragItem, useRepositoryDragDrop } from '../../../hooks/bank/useRepositoryDragDrop'
import type { BankDragItem, FolderSummary } from '../../../types/assignmentBank.types'

export function MaterialRepositoryContainer() {
  const repo = useMaterialsRepository()
  const drag = useRepositoryDragDrop(repo.moveItem, repo.isPending)
  const [moveTarget, setMoveTarget] = useState<BankDragItem | null>(null)
  const [destination, setDestination] = useState<FolderSummary | null>(null)
  const openMove = (item: BankDragItem) => { setMoveTarget(item); setDestination(null) }
  const moveSelected = async () => {
    if (moveTarget && await repo.moveItem(moveTarget, destination?.folderId ?? null)) setMoveTarget(null)
  }
  return <div className="materials-repository-page">
    <MaterialRepositoryHeader currentFolder={repo.currentFolder} folderLoading={!!repo.selectedFolderId && !repo.currentFolder}
      pending={repo.isPending} viewMode={repo.viewMode} onViewModeChange={repo.setViewMode}
      onCreateFolderClick={() => repo.setIsCreateFolderOpen(true)} onBackToRoot={() => repo.navigateFolder(null)} />
    {repo.error && <Alert type="error" showIcon title={repo.error}
      action={<Button onClick={() => void repo.refresh()}>Tải lại dữ liệu</Button>} />}
    <div className="material-bank-layout">
      <RepositoryFolderTree selectedId={repo.selectedFolderId} onSelect={repo.navigateFolder} drag={drag} />
      <main className="material-bank-content">
        <nav aria-label="Đường dẫn thư mục" className="material-bank-breadcrumbs">
          <span {...drag.targetProps(null)}><Button type="text" onClick={() => repo.navigateFolder(null)}>Tất cả bài tập</Button></span>
          {repo.breadcrumbs.map(folder => <span key={folder.folderId} {...drag.targetProps(folder.folderId)}>
            / <Button type="text" onClick={() => repo.navigateFolder(folder)}>{folder.name}</Button>
          </span>)}
        </nav>
        <Input aria-label="Tìm bài tập trong thư mục" placeholder="Tìm bài tập trong thư mục…" value={repo.searchQuery}
          maxLength={255} onChange={event => repo.setSearchQuery(event.target.value)} allowClear />
        {repo.folders.length > 0 && (
          <section className="material-folders-section">
            <h2 className="material-repo-section-title">Thư mục</h2>
            <div className="material-folders-grid">
              {repo.folders.map(folder => <div key={folder.folderId} {...drag.targetProps(folder.folderId)}>
                <MaterialFolderCard folder={folder} onClick={() => repo.navigateFolder(folder)}
                  dragProps={drag.sourceProps(folderDragItem(folder))}
                  onMove={() => openMove(folderDragItem(folder))}
                  onRename={repo.isPending ? undefined : repo.setRenameTarget}
                  onDelete={repo.isPending ? undefined : repo.setDeleteTarget} />
              </div>)}
            </div>
          </section>
        )}
        <section className="material-files-section">
          <h2 className="material-repo-section-title">{repo.currentFolder ? `Bài tập trong ${repo.currentFolder.name}` : 'Tất cả bài tập'}</h2>
          {repo.isLoading ? <p>Đang tải dữ liệu…</p> : <>
            <div className={repo.viewMode === 'grid' ? 'material-files-grid' : 'material-files-list'}>
              {repo.files.map(file => <MaterialFileCard key={file.assignmentId} file={file} viewMode={repo.viewMode}
                onClick={repo.setPreviewFile} onMove={() => openMove(assignmentDragItem(file))}
                dragProps={drag.sourceProps(assignmentDragItem(file))} />)}
            </div>
            {repo.files.length === 0 && <p>{repo.searchQuery ? 'Không tìm thấy bài tập phù hợp.' : 'Chưa có bài tập tại đây.'}</p>}
            <Pagination current={repo.page} total={repo.totalCount} pageSize={20} showSizeChanger={false}
              hideOnSinglePage onChange={repo.setPage} />
          </>}
        </section>
      </main>
    </div>
    {repo.isCreateFolderOpen && <CreateFolderModal open pending={repo.isPending}
      onClose={() => repo.setIsCreateFolderOpen(false)} onSubmit={repo.createFolder} />}
    {repo.renameTarget && <CreateFolderModal key={repo.renameTarget.folderId} open pending={repo.isPending}
      initialName={repo.renameTarget.name} title="Đổi tên thư mục" submitLabel="Lưu tên"
      onClose={() => repo.setRenameTarget(null)} onSubmit={repo.renameFolder} />}
    <Modal title={`Xóa thư mục ${repo.deleteTarget?.name ?? ''}?`} open={!!repo.deleteTarget}
      onCancel={() => { if (!repo.isPending) repo.setDeleteTarget(null) }} closable={!repo.isPending}
      footer={[
        <Button key="cancel" disabled={repo.isPending} onClick={() => repo.setDeleteTarget(null)}>Hủy</Button>,
        <Button key="folder" disabled={repo.isPending} onClick={() => void repo.deleteFolder('MOVE_TO_ROOT')}>Chỉ xóa thư mục</Button>,
        <Button key="all" danger disabled={repo.isPending} onClick={() => void repo.deleteFolder('REMOVE_FROM_BANK')}>Gỡ tất cả khỏi Kho</Button>,
      ]}>
      <p>Thư mục chứa {repo.deleteTarget?.subtreeAssignmentCount ?? 0} bài tập và {repo.deleteTarget?.descendantFolderCount ?? 0} thư mục con.</p>
      <p>Chỉ xóa thư mục: chuyển nội dung trực tiếp lên thư mục cha hoặc “Tất cả bài tập”.</p>
      <p>Gỡ tất cả khỏi Kho: gỡ cả cây thư mục và bài tập khỏi Kho. Bài tập trong lớp, bài làm, điểm và file vẫn được giữ nguyên.</p>
    </Modal>
    <Modal title={`Di chuyển ${moveTarget?.name ?? ''}`} open={!!moveTarget}
      onCancel={() => { if (!repo.isPending) setMoveTarget(null) }} onOk={() => void moveSelected()}
      confirmLoading={repo.isPending} okText="Di chuyển" cancelText="Hủy"
      okButtonProps={{
        disabled: !moveTarget || moveTarget.parentId === (destination?.folderId ?? null)
          || (moveTarget.kind === 'folder' && moveTarget.id === destination?.folderId)
      }}>
      <p>Đích: {destination?.name ?? 'Tất cả bài tập'}</p>
      {repo.error && <Alert type="error" title={repo.error} />}
      <RepositoryFolderTree selectedId={destination?.folderId ?? null} onSelect={setDestination} />
    </Modal>
    <Modal title={repo.previewFile?.title ?? 'Chi tiết bài tập'} open={!!repo.previewFile}
      onCancel={() => repo.setPreviewFile(null)} footer={null}>
      <p>Trạng thái: {repo.previewFile?.status === 'Closed' ? 'Đã đóng' : 'Đã phát hành'}</p>
      <p>Nội dung và kết quả bài tập được quản lý tại lớp học.</p>
    </Modal>
  </div>
}
