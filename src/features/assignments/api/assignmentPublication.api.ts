import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { AssignmentImportJob } from '../types/assignmentImport.types'
import type { PublishAssignmentInput, PublishAssignmentResponse } from '../types/assignmentPublication.types'

export const assignmentPublicationApi = {
  async verify(jobId: string): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJob>(assignmentEndpoints.verify(jobId))
    return response.data
  },

  async publish(jobId: string, input: PublishAssignmentInput): Promise<PublishAssignmentResponse> {
    const response = await apiClient.post<PublishAssignmentResponse>(assignmentEndpoints.publish(jobId), input)
    return response.data
  },
}
