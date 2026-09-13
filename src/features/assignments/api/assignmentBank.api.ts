import { apiClient } from '@/services/api/apiClient'
import { materialEndpoints } from './assignmentBankEndpoints'
import type { AssignmentBankPageResponse, AssignmentFolderListing, CreateFolderInput, FolderSummary,
  MaterialFile, MoveFolderInput, MoveMaterialInput, RenameFolderInput, DeleteFolderInput } from '../types/assignmentBank.types'

export const materialsApi = {
  async getFolders(parentFolderId: string | null = null, signal?: AbortSignal): Promise<AssignmentFolderListing> {
    return (await apiClient.get<AssignmentFolderListing>(materialEndpoints.folders, {
      params: { parentFolderId: parentFolderId ?? undefined }, signal,
    })).data
  },
  async getBankMaterials(folderId: string | null = null, search = '', page = 1, pageSize = 20, signal?: AbortSignal): Promise<AssignmentBankPageResponse> {
    return (await apiClient.get<AssignmentBankPageResponse>(materialEndpoints.bank, {
      params: { folderId: folderId ?? undefined, search: search || undefined, page, pageSize }, signal,
    })).data
  },
  async createFolder(input: CreateFolderInput): Promise<FolderSummary> {
    return (await apiClient.post<FolderSummary>(materialEndpoints.folders, {
      name: input.name, parentFolderId: input.parentFolderId ?? null,
    })).data
  },
  async renameFolder(input: RenameFolderInput): Promise<FolderSummary> {
    return (await apiClient.patch<FolderSummary>(materialEndpoints.folderItem(input.folderId), {
      name: input.name, expectedVersion: input.expectedVersion,
    })).data
  },
  async moveFolder(input: MoveFolderInput): Promise<FolderSummary> {
    return (await apiClient.patch<FolderSummary>(materialEndpoints.folderParent(input.folderId), {
      parentFolderId: input.parentFolderId, expectedVersion: input.expectedVersion,
    })).data
  },
  async deleteFolder(input: DeleteFolderInput): Promise<void> {
    await apiClient.delete(materialEndpoints.folderItem(input.folderId), {
      params: { mode: input.mode, expectedVersion: input.expectedVersion },
    })
  },
  async moveMaterial(input: MoveMaterialInput): Promise<MaterialFile> {
    return (await apiClient.patch<MaterialFile>(materialEndpoints.materialFolder(input.assignmentId), {
      folderId: input.folderId, expectedVersion: input.expectedVersion,
    })).data
  },
}
