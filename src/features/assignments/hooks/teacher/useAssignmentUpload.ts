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
      sessionId: response.sessionId,
      subjectId: response.subjectId,
      gradeId: response.gradeId,
      originalFileName: response.fileName,
      createdAt: new Date().toISOString(),
    }),
  })
}
