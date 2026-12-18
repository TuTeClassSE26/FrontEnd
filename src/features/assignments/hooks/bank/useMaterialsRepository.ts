import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { materialsApi } from '../../api/assignmentBank.api'
import type { AssignmentFolderListing, BankDragItem, DeleteFolderMode, FolderSummary, MaterialFile, MaterialFolder, ViewMode } from '../../types/assignmentBank.types'
import { materialsQueryKeys } from './materialQueryKeys'
import { useMaterialFolders } from './useMaterialFolders'

const errorMessages = {
  BANK_VERSION_CONFLICT: 'Dữ liệu đã thay đổi. Hãy kiểm tra lại rồi thực hiện lại thao tác.',
  FOLDER_NAME_CONFLICT: 'Đã có thư mục cùng tên tại vị trí này.',
  FOLDER_CYCLE: 'Không thể chuyển thư mục vào chính nó hoặc thư mục con của nó.',
  ASSIGNMENT_NOT_IN_BANK: 'Bài tập này không còn trong Kho.',
}

export function useMaterialsRepository() {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const selectedFolderId = params.get('folderId') || null
  // Opened for a class (from its session or assignment list): only the assignments of the same subject and grade.
  const forClassId = params.get('classId') || null
  const [selectedSummary, setSelectedSummary] = useState<FolderSummary | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const search = useDebounce(searchQuery)
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<MaterialFile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MaterialFolder | null>(null)
  const [renameTarget, setRenameTarget] = useState<MaterialFolder | null>(null)
  const [removeTarget, setRemoveTarget] = useState<MaterialFile | null>(null)
  const [reuseTarget, setReuseTarget] = useState<MaterialFile | null>(null)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const [isPending, setPending] = useState(false)
  // Search and page belong to one folder: reset when it changes, including via the browser's Back button.
  const [seenFolderId, setSeenFolderId] = useState(selectedFolderId)
  if (seenFolderId !== selectedFolderId) {
    setSeenFolderId(selectedFolderId); setSearchQuery(''); setPage(1); setError('')
  }

  const foldersQuery = useMaterialFolders(selectedFolderId)
  const bankQuery = useQuery({
    queryKey: materialsQueryKeys.bank(selectedFolderId, search, page, forClassId),
    queryFn: ({ signal }) => materialsApi.getBankMaterials(selectedFolderId, search, page, 20, signal, forClassId),
  })
  const currentFolder = foldersQuery.data?.breadcrumbs.find(f => f.folderId === selectedFolderId)
    ?? (selectedSummary?.folderId === selectedFolderId ? selectedSummary : null)

  function navigateFolder(folder: FolderSummary | null) {
    setSelectedSummary(folder)
    setSearchQuery('')
    setPage(1)
    setError('')
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (folder) next.set('folderId', folder.folderId)
      else next.delete('folderId')
      return next
    })
  }

  // Serialize UI writes. Server versions remain authoritative; never retry a stale write.
  async function execute(operation: () => Promise<void>): Promise<boolean> {
    if (busy.current) return false
    busy.current = true
    setPending(true)
    setError('')
    try {
      await operation()
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all })
      return true
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Không thể cập nhật Kho bài tập.', errorMessages))
      setDeleteTarget(null)
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all })
      return false
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  const createMutation = useMutation({
    mutationFn: materialsApi.createFolder,
    onSuccess: async (folder, input) => {
      const key = materialsQueryKeys.folders(input.parentFolderId ?? null)
      await queryClient.cancelQueries({ queryKey: key, exact: true })
      queryClient.setQueryData<AssignmentFolderListing>(key, old => ({
        breadcrumbs: old?.breadcrumbs ?? [],
        items: [...(old?.items ?? []).filter(f => f.folderId !== folder.folderId), {
          ...folder, assignmentCount: 0, subtreeAssignmentCount: 0, descendantFolderCount: 0,
        }].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
      }))
      setIsCreateFolderOpen(false)
    },
  })

  const createFolder = (name: string) => execute(async () => {
    await createMutation.mutateAsync({ name, parentFolderId: selectedFolderId })
  })
  const renameMutation = useMutation({ mutationFn: materialsApi.renameFolder })
  const moveFolderMutation = useMutation({ mutationFn: materialsApi.moveFolder })
  const moveAssignmentMutation = useMutation({ mutationFn: materialsApi.moveMaterial })
  const deleteMutation = useMutation({ mutationFn: materialsApi.deleteFolder })
  const removeMutation = useMutation({
    mutationFn: (file: MaterialFile) => materialsApi.removeFromBank(file.assignmentId, file.concurrencyToken),
  })
  /** Takes the assignment out of the bank; it stays in its class with attempts and grades. */
  const removeFromBank = () => {
    if (!removeTarget) return Promise.resolve(false)
    const target = removeTarget
    return execute(async () => {
      await removeMutation.mutateAsync(target)
      setRemoveTarget(null)
      if (previewFile?.assignmentId === target.assignmentId) setPreviewFile(null)
    })
  }
  const renameFolder = (name: string) => execute(async () => {
    if (!renameTarget) return
    const fresh = await renameMutation.mutateAsync({ folderId: renameTarget.folderId, name, expectedVersion: renameTarget.concurrencyToken })
    if (fresh.folderId === selectedFolderId) setSelectedSummary(fresh)
    setRenameTarget(null)
  })
  const moveItem = (item: BankDragItem, parentId: string | null) => {
    if (item.parentId === parentId || (item.kind === 'folder' && item.id === parentId)) return Promise.resolve(false)
    return execute(async () => {
      if (item.kind === 'folder') await moveFolderMutation.mutateAsync({ folderId: item.id, parentFolderId: parentId, expectedVersion: item.version })
      else await moveAssignmentMutation.mutateAsync({ assignmentId: item.id, folderId: parentId, expectedVersion: item.version })
      setPage(1)
    })
  }
  const deleteFolder = (mode: DeleteFolderMode) => {
    if (!deleteTarget) return Promise.resolve(false)
    const target = deleteTarget
    return execute(async () => {
      await deleteMutation.mutateAsync({ folderId: target.folderId, mode, expectedVersion: target.concurrencyToken })
      setDeleteTarget(null)
    })
  }

  return {
    selectedFolderId, currentFolder, navigateFolder,
    breadcrumbs: foldersQuery.data?.breadcrumbs ?? [],
    folders: foldersQuery.data?.items ?? [], files: bankQuery.data?.items ?? [],
    searchQuery, setSearchQuery: (value: string) => { setSearchQuery(value); setPage(1) },
    page, setPage, totalCount: bankQuery.data?.totalCount ?? 0,
    viewMode, setViewMode, previewFile, setPreviewFile,
    isCreateFolderOpen, setIsCreateFolderOpen, createFolder,
    deleteTarget, setDeleteTarget, deleteFolder, moveItem,
    renameTarget, setRenameTarget, renameFolder,
    removeTarget, setRemoveTarget, removeFromBank,
    reuseTarget, setReuseTarget,
    isPending, isLoading: foldersQuery.isLoading || bankQuery.isLoading,
    error: error || (foldersQuery.error || bankQuery.error
      ? getApiErrorMessage(foldersQuery.error ?? bankQuery.error, 'Không thể tải Kho bài tập.') : ''),
    refresh: () => queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all }),
  }
}
