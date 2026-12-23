import { useMutation } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { trackAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import type { CreateAssignmentAiGenerateInput } from '../../types/assignmentImport.types'

export function useAssignmentAiGenerate() {
  return useMutation({
    mutationFn: (input: CreateAssignmentAiGenerateInput) => assignmentImportApi.createAiGenerate(input),
    onSuccess: (response, input) => trackAssignmentImportJob({
      jobId: response.jobId,
      examName: input.examName,
      classId: input.classId,
      sessionId: response.sessionId,
      subjectId: response.subjectId,
      gradeId: response.gradeId,
      originalFileName: 'ai-generated',
      createdAt: new Date().toISOString(),
    }),
  })
}
