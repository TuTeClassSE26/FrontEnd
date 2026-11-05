import { apiClient } from '@/services/api/apiClient'
import type { CurriculumTree, TextbookSeriesItem } from './curriculum.types'

export const curriculumApi = {
  async listSeries(subjectId: string, gradeId: string): Promise<TextbookSeriesItem[]> {
    const response = await apiClient.get<TextbookSeriesItem[]>('/api/curriculum/series', {
      params: { subjectId, gradeId },
    })
    return response.data
  },

  async getTree(subjectId: string, gradeId: string, textbookSeriesId: string): Promise<CurriculumTree> {
    const response = await apiClient.get<CurriculumTree>('/api/curriculum/tree', {
      params: { subjectId, gradeId, textbookSeriesId },
    })
    return response.data
  },
}
