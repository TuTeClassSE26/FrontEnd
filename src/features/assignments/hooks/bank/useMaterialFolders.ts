import { useQuery } from '@tanstack/react-query'
import { materialsApi } from '../../api/assignmentBank.api'
import { materialsQueryKeys } from './materialQueryKeys'

export function useMaterialFolders(parentId: string | null, enabled = true) {
  return useQuery({
    queryKey: materialsQueryKeys.folders(parentId),
    queryFn: ({ signal }) => materialsApi.getFolders(parentId, signal),
    enabled,
  })
}
