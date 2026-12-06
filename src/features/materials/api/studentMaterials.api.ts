import { apiClient } from '@/services/api/apiClient'

export interface StudentSharedMaterial {
  materialId: string
  title: string
  fileName: string | null
  kind: 'media' | 'docs' | 'links'
  createdAt: string
  classId: string
  className: string
  link: string | null
  fileSize: number
}

export async function getStudentMaterials(classId?: string): Promise<StudentSharedMaterial[]> {
  return (await apiClient.get<StudentSharedMaterial[]>('/api/student/materials', {
    params: classId ? { classId } : undefined,
  })).data
}
