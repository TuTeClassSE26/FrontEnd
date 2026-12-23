import { apiClient } from '@/services/api/apiClient'
import type { TeacherReferenceContext,TeacherReferenceState } from '../types/teacherReference.types'

const base = ({ assignmentId, questionId }: TeacherReferenceContext) =>
  `/api/v1/assignments/${encodeURIComponent(assignmentId.trim().toLowerCase())}/questions/${encodeURIComponent(questionId.trim().toLowerCase())}/teacher-reference`
const read = (data: TeacherReferenceState, context: TeacherReferenceContext): TeacherReferenceState => {
  if (!data || !Number.isInteger(data.referenceVersion) || data.referenceVersion < 0 ||
      typeof data.jobId !== 'string' || typeof data.text !== 'string' || !Array.isArray(data.attachments) ||
      !['empty', 'draft', 'extracting', 'ready', 'reviewRequired', 'approved', 'extractionFailed'].includes(data.status) ||
      data.attachments.some(file => !file || typeof file.attachmentId !== 'string' || typeof file.fileName !== 'string' ||
        !['image', 'pdf', 'docx'].includes(file.kind) || !Number.isInteger(file.orderIndex) || typeof file.source?.key !== 'string')) {
    throw new Error('Phản hồi nguồn tham chiếu không hợp lệ.')
  }
  if (data.status === 'approved' && !data.approvedSolution?.trim()) throw new Error('Lời giải đã duyệt không hợp lệ.')
  const extraction = data.extraction
  if (extraction && (extraction.schemaVersion !== 1 || extraction.referenceVersion !== data.referenceVersion ||
      extraction.jobId?.toLowerCase() !== data.jobId.toLowerCase() ||
      extraction.assignmentId?.toLowerCase() !== context.assignmentId.toLowerCase() ||
      extraction.questionId?.toLowerCase() !== context.questionId.toLowerCase() || !extraction.teacherReference ||
      !['ready', 'reviewRequired'].includes(extraction.status) ||
      (extraction.status === 'ready' && (typeof extraction.rawSolution !== 'string' || !extraction.rawSolution.trim())) ||
      (extraction.status === 'reviewRequired' && extraction.rawSolution !== null) ||
      (extraction.teacherReference.attachments != null && (!Array.isArray(extraction.teacherReference.attachments) ||
        extraction.teacherReference.attachments.some(file => !file || (file.mmd != null && typeof file.mmd !== 'string') ||
          (file.figures != null && !Array.isArray(file.figures))))))) throw new Error('Kết quả OCR thuộc nguồn hoặc câu hỏi khác, hoặc có nội dung không hợp lệ.')
  if (['ready', 'reviewRequired', 'approved'].includes(data.status) && !extraction) throw new Error('Thiếu kết quả OCR hiện tại.')
  return data
}
export const teacherReferenceApi = {
  async preview(attachmentId: string) {
    const { data } = await apiClient.get<{ attachmentId: string; fileName: string; contentType: string; url: string; expiresAt: string }>(
      `/api/v1/teacher-reference/attachments/${encodeURIComponent(attachmentId.toLowerCase())}/preview`)
    if (data.attachmentId?.toLowerCase() !== attachmentId.toLowerCase() || !/^https?:\/\//i.test(data.url) || !Number.isFinite(Date.parse(data.expiresAt))) {
      throw new Error('URL xem tệp không hợp lệ.')
    }
    return data
  },
  async get(context: TeacherReferenceContext) {
    return read((await apiClient.get<TeacherReferenceState>(base(context))).data, context)
  },
  async upload(context: TeacherReferenceContext, expectedVersion: number, file: File) {
    if (!/\.(png|jpe?g|webp|pdf|docx)$/i.test(file.name) || file.size > 5 * 1024 * 1024 || file.size === 0) {
      throw new Error('Chọn PNG, JPEG, WEBP, PDF hoặc DOCX có nội dung, tối đa 5 MB.')
    }
    const body = new FormData()
    body.append('file', file)
    body.append('expectedVersion', String(expectedVersion))
    return read((await apiClient.post<TeacherReferenceState>(`${base(context)}/attachments`, body, { timeout: 60_000 })).data, context)
  },
  async update(context: TeacherReferenceContext, expectedVersion: number, text: string, attachmentIds: string[]) {
    return read((await apiClient.put<TeacherReferenceState>(base(context), { expectedVersion, text, attachmentIds })).data, context)
  },
  async extract(context: TeacherReferenceContext, expectedVersion: number) {
    return read((await apiClient.post<TeacherReferenceState>(`${base(context)}/extract`, { expectedVersion }, { timeout: 330_000 })).data, context)
  },
  async approve(context: TeacherReferenceContext, expectedVersion: number, jobId: string, rawSolution: string) {
    return read((await apiClient.post<TeacherReferenceState>(`${base(context)}/approve`, { expectedVersion, jobId, rawSolution })).data, context)
  },
}
