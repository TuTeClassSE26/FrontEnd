import { useMutation } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { trackAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import type { CreateAssignmentImportInput } from '../../types/assignmentImport.types'

export function useAssignmentUpload() {
  return useMutation({
    mutationFn: (input: CreateAssignmentImportInput) => assignmentImportApi.create(input),
    onSuccess: (response, input) => trackAssignmentImportJob({
      jobId: response.jobId,
      examName: input.examName,
      classId: input.classId,
      createdAt: new Date().toISOString(),
    }),
  })
}
