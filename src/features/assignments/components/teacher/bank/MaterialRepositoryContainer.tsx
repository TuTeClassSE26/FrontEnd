import { useState } from 'react'
import { Alert, Button, Input, Modal, Pagination } from 'antd'
import { useSearchParams } from 'react-router-dom'
import { BankAssignmentDetailDrawer } from './BankAssignmentDetailDrawer'
import { CreateFolderModal } from './CreateFolderModal'
import { ReuseBankAssignmentModal } from './ReuseBankAssignmentModal'
import { MaterialFileCard } from './MaterialFileCard'
import { MaterialFolderCard } from './MaterialFolderCard'
import { MaterialRepositoryHeader } from './MaterialRepositoryHeader'
import { RepositoryFolderTree } from './RepositoryFolderTree'
import { useMaterialsRepository } from '../../../hooks/bank/useMaterialsRepository'
import { assignmentDragItem, folderDragItem, useRepositoryDragDrop } from '../../../hooks/bank/useRepositoryDragDrop'
import type { BankDragItem, FolderSummary } from '../../../types/assignmentBank.types'

interface MaterialRepositoryContainerProps {
  activeTab?: 'materials' | 'assignments'
  onTabChange?: (tab: 'materials' | 'assignments') => void
}

export function MaterialRepositoryContainer({ activeTab = 'assignments', onTabChange }: MaterialRepositoryContainerProps = {}) {
  const repo = useMaterialsRepository()
  // Opened from a session ("Từ ngân hàng đề"): the class and session are already chosen.
  const [pickParams] = useSearchParams()
  const presetClassId = pickParams.get('classId')
  const presetSessionId = pickParams.get('sessionId')
  const drag = useRepositoryDragDrop(repo.moveItem, repo.isPending)
  const [moveTarget, setMoveTarget] = useState<BankDragItem | null>(null)
  const [destination, setDestination] = useState<FolderSummary | null>(null)
  const openMove = (item: BankDragItem) => { setMoveTarget(item); setDestination(null) }
  const moveSelected = async () => {
    if (moveTarget && await repo.moveItem(moveTarget, destination?.folderId ?? null)) setMoveTarget(null)
  }

  const parentFolder = repo.currentFolder?.parentFolderId
    ? (repo.breadcrumbs.find(b => b.folderId === repo.currentFolder?.parentFolderId)
        ?? { folderId: repo.currentFolder.parentFolderId, parentFolderId: null, name: '', concurrencyToken: '' })
    : null

  const breadcrumbs = repo.breadcrumbs.map(b => ({ id: b.folderId, name: b.name }))

  const handleNavigateBreadcrumb = (folderId: string | null) => {
    if (!folderId) {
      repo.navigateFolder(null)
      return
    }
    const target = repo.breadcrumbs.find(b => b.folderId === folderId)
      ?? repo.folders.find(f => f.folderId === folderId)
      ?? { folderId, parentFolderId: null, name: '', concurrencyToken: '' }
    repo.navigateFolder(target)
  }

  return <div className="materials-repository-page">
    <MaterialRepositoryHeader currentFolder={repo.currentFolder} folderLoading={!!repo.selectedFolderId && !repo.currentFolder}
      pending={repo.isPending}
      parentDropProps={drag.targetProps(repo.currentFolder?.parentFolderId ?? null)}
      onBackToRoot={() => repo.navigateFolder(parentFolder)}
      rootTitle="Kho bài tập"
      breadcrumbs={breadcrumbs}
      onNavigateBreadcrumb={handleNavigateBreadcrumb}
      activeTab={activeTab} onTabChange={repo.selectedFolderId ? undefined : onTabChange}
      onCreateFolderClick={() => repo.setIsCreateFolderOpen(true)}
      viewMode={repo.viewMode} onViewModeChange={repo.setViewMode}
      hideFolderTitle hideBackButton
      actionsFooter={repo.selectedFolderId ? <div className="material-library-toolbar">
        <Input.Search key={repo.selectedFolderId} aria-label="Tìm bài tập" placeholder="Tìm bài tập trong thư mục…" allowClear onSearch={repo.setSearchQuery} />
      </div> : undefined} />
    {presetClassId && <Alert type="info" showIcon message={presetSessionId
      ? 'Chỉ hiện đề cùng khối, cùng môn với lớp này. Chọn một đề rồi bấm “Giao lại”: lớp, buổi học và hạn làm bài được điền sẵn, bạn xem lại đề trước khi công bố.'
      : 'Chỉ hiện đề cùng khối, cùng môn với lớp này.'} />}
    {repo.error && <Alert type="error" showIcon title={repo.error}
      action={<Button onClick={() => void repo.refresh()}>Tải lại dữ liệu</Button>} />}
    <div className="material-bank-layout">
      <main className="material-bank-content">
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
                onReuse={repo.isPending ? undefined : repo.setReuseTarget}
                onDelete={repo.isPending ? undefined : repo.setRemoveTarget}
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
    <Modal centered title={`Xóa thư mục ${repo.deleteTarget?.name ?? ''}?`} open={!!repo.deleteTarget}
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
    <Modal centered title={`Di chuyển ${moveTarget?.name ?? ''}`} open={!!moveTarget}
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
    <BankAssignmentDetailDrawer file={repo.previewFile} onClose={() => repo.setPreviewFile(null)}
      onReuse={repo.setReuseTarget} onRemove={repo.setRemoveTarget} />
    <ReuseBankAssignmentModal key={repo.reuseTarget?.assignmentId ?? 'none'} file={repo.reuseTarget}
      presetClassId={presetClassId} presetSessionId={presetSessionId}
      onClose={() => repo.setReuseTarget(null)} />
    <Modal centered title={`Gỡ "${repo.removeTarget?.title ?? ''}" khỏi Kho?`} open={!!repo.removeTarget}
      onCancel={() => { if (!repo.isPending) repo.setRemoveTarget(null) }} closable={!repo.isPending}
      okText="Gỡ khỏi kho" okButtonProps={{ danger: true }} cancelText="Hủy" confirmLoading={repo.isPending}
      onOk={() => void repo.removeFromBank()}>
      <p>Bài tập sẽ không còn trong Kho nên không giao lại được nữa.</p>
      <p>Bài tập trong lớp, bài làm, điểm và các lần đã giao lại vẫn được giữ nguyên.</p>
    </Modal>
  </div>
}
