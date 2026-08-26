import { delay, http, HttpResponse } from 'msw'
import type { UpdateAssignmentQuestionInput } from '@/features/assignments/types/assignmentQuestion.types'
import type { PublishAssignmentInput } from '@/features/assignments/types/assignmentPublication.types'
import { createMockAssignmentJob, getMockAssignments, mockAssignmentJobs, publishMockAssignment, refreshMockAssignmentJob } from './assignmentImport.data'

const notFound = () => HttpResponse.json({ title: 'Không tìm thấy tiến trình xử lý đề.' }, { status: 404 })

export const assignmentImportHandlers = [
  http.get('*/api/assignments', ({ request }) => {
    const classId = new URL(request.url).searchParams.get('classId')
    if (!classId) return HttpResponse.json({ title: 'classId là bắt buộc.' }, { status: 400 })
    return HttpResponse.json(getMockAssignments(classId))
  }),
  http.post('*/api/exam-imports', async ({ request }) => {
    await delay(450)
    const form = await request.formData()
    const file = form.get('file')
    const examName = String(form.get('examName') ?? '')
    const classId = String(form.get('classId') ?? '')
    if (!(file instanceof File) || !examName || !classId) return HttpResponse.json({ title: 'Dữ liệu upload không hợp lệ.' }, { status: 400 })
    const job = createMockAssignmentJob({
      examName,
      classId,
      fileName: file.name,
      subjectName: String(form.get('subjectId') ?? 'Môn học'),
      gradeLevel: String(form.get('gradeLevel') ?? ''),
    })
    return HttpResponse.json({ jobId: job.jobId, status: 'QUEUED' as const }, { status: 202 })
  }),
  http.get('*/api/exam-imports/:jobId', ({ params }) => {
    const record = mockAssignmentJobs.get(String(params.jobId))
    return record ? HttpResponse.json(refreshMockAssignmentJob(record)) : notFound()
  }),
  http.get('*/api/exam-imports/:jobId/review', ({ params }) => {
    const record = mockAssignmentJobs.get(String(params.jobId))
    if (!record) return notFound()
    refreshMockAssignmentJob(record)
    if (!['REVIEW_REQUIRED', 'VERIFIED', 'PUBLISHED'].includes(record.job.status)) return HttpResponse.json({ title: 'Đề chưa sẵn sàng để review.' }, { status: 409 })
    return HttpResponse.json(record.review)
  }),
  http.patch('*/api/exam-imports/:jobId/questions/:questionId', async ({ params, request }) => {
    const record = mockAssignmentJobs.get(String(params.jobId))
    if (!record) return notFound()
    const index = record.review.questions.findIndex((question) => question.questionId === String(params.questionId))
    if (index < 0) return HttpResponse.json({ title: 'Không tìm thấy câu hỏi.' }, { status: 404 })
    const input = await request.json() as UpdateAssignmentQuestionInput
    record.review.questions[index] = {
      ...record.review.questions[index],
      ...input,
      selectionMode: input.type === 'MULTIPLE_CHOICE' ? input.selectionMode ?? 'SINGLE' : undefined,
    }
    return HttpResponse.json(record.review.questions[index])
  }),
  http.post('*/api/exam-imports/:jobId/verify', ({ params }) => {
    const record = mockAssignmentJobs.get(String(params.jobId))
    if (!record) return notFound()
    if (record.job.status !== 'REVIEW_REQUIRED') return HttpResponse.json({ title: 'Chỉ đề đang review mới được xác nhận.' }, { status: 409 })
    record.job.status = 'VERIFIED'
    record.review.job = record.job
    return HttpResponse.json(record.job)
  }),
  http.post('*/api/exam-imports/:jobId/publish', async ({ params, request }) => {
    const record = mockAssignmentJobs.get(String(params.jobId))
    if (!record) return notFound()
    if (record.job.status !== 'VERIFIED') return HttpResponse.json({ title: 'Đề phải được xác nhận trước khi xuất bản.' }, { status: 409 })
    record.job.status = 'PUBLISHED'
    record.review.job = record.job
    const publication = await request.json() as PublishAssignmentInput
    return HttpResponse.json({ assignmentId: publishMockAssignment(record, publication), status: 'PUBLISHED' as const })
  }),
]
