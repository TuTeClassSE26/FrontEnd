import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { materialsApi } from '@/features/assignments/api/assignmentBank.api'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))
beforeEach(() => vi.resetAllMocks())

describe('repository uses the real bank contract', () => {
  it('keeps empty lists empty instead of replacing them with demo files/folders', async () => {
    const folders = { items: [], breadcrumbs: [] }
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: folders })
    expect(await materialsApi.getFolders()).toEqual(folders)
    const page = { items: [], totalCount: 0, page: 1, pageSize: 20 }
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: page })
    expect(await materialsApi.getBankMaterials()).toEqual(page)
  })
  it('propagates reads and create errors without fake IDs or success', async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error('403'))
    vi.mocked(apiClient.post).mockRejectedValue(new Error('409'))
    await expect(materialsApi.getFolders()).rejects.toThrow('403')
    await expect(materialsApi.getBankMaterials()).rejects.toThrow('403')
    await expect(materialsApi.createFolder({ name: 'X' })).rejects.toThrow('409')
  })
  it('sends the parent for create and actual UUID/version for both move APIs', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} })
    vi.mocked(apiClient.patch).mockResolvedValue({ data: {} })
    await materialsApi.createFolder({ name: 'X', parentFolderId: 'A' })
    expect(apiClient.post).toHaveBeenCalledWith('/api/assignments/folders', { name: 'X', parentFolderId: 'A' })
    await materialsApi.moveFolder({ folderId: 'X', parentFolderId: 'B', expectedVersion: 'server-version' })
    expect(apiClient.patch).toHaveBeenCalledWith('/api/assignments/folders/X/parent', { parentFolderId: 'B', expectedVersion: 'server-version' })
    await materialsApi.moveMaterial({ assignmentId: 'file', folderId: null, expectedVersion: 'answer-version' })
    expect(apiClient.patch).toHaveBeenCalledWith('/api/assignments/file/folder', { folderId: null, expectedVersion: 'answer-version' })
  })
  it.each(['MOVE_TO_ROOT', 'REMOVE_FROM_BANK'] as const)('sends explicit delete mode %s and current version', async mode => {
    vi.mocked(apiClient.delete).mockResolvedValue({})
    await materialsApi.deleteFolder({ folderId: 'A', mode, expectedVersion: 'server-version' })
    expect(apiClient.delete).toHaveBeenCalledWith('/api/assignments/folders/A', { params: { mode, expectedVersion: 'server-version' } })
  })
})
