import { delay, http, HttpResponse } from 'msw'
import type { UpdateExamQuestionInput } from '@/features/assignments/types/examImport.types'
import { createMockExamJob, getMockAssignments, mockExamJobs, publishMockAssignment, refreshMockJob } from './examImport.data'

const notFound = () => HttpResponse.json({ title: 'Không tìm thấy tiến trình xử lý đề.' }, { status: 404 })

export const examImportHandlers = [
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
    const job = createMockExamJob({
      examName,
      classId,
      fileName: file.name,
      subjectName: String(form.get('subjectId') ?? 'Môn học'),
      gradeLevel: String(form.get('gradeLevel') ?? ''),
    })
    return HttpResponse.json({ jobId: job.jobId, status: 'QUEUED' as const }, { status: 202 })
  }),
  http.get('*/api/exam-imports/:jobId', ({ params }) => {
    const record = mockExamJobs.get(String(params.jobId))
    return record ? HttpResponse.json(refreshMockJob(record)) : notFound()
  }),
  http.get('*/api/exam-imports/:jobId/review', ({ params }) => {
    const record = mockExamJobs.get(String(params.jobId))
    if (!record) return notFound()
    refreshMockJob(record)
    if (!['REVIEW_REQUIRED', 'VERIFIED', 'PUBLISHED'].includes(record.job.status)) return HttpResponse.json({ title: 'Đề chưa sẵn sàng để review.' }, { status: 409 })
    return HttpResponse.json(record.review)
  }),
  http.patch('*/api/exam-imports/:jobId/questions/:questionId', async ({ params, request }) => {
    const record = mockExamJobs.get(String(params.jobId))
    if (!record) return notFound()
    const index = record.review.questions.findIndex((question) => question.questionId === String(params.questionId))
    if (index < 0) return HttpResponse.json({ title: 'Không tìm thấy câu hỏi.' }, { status: 404 })
    const input = await request.json() as UpdateExamQuestionInput
    record.review.questions[index] = { ...record.review.questions[index], ...input }
    return HttpResponse.json(record.review.questions[index])
  }),
  http.post('*/api/exam-imports/:jobId/verify', ({ params }) => {
    const record = mockExamJobs.get(String(params.jobId))
    if (!record) return notFound()
    if (record.job.status !== 'REVIEW_REQUIRED') return HttpResponse.json({ title: 'Chỉ đề đang review mới được xác nhận.' }, { status: 409 })
    record.job.status = 'VERIFIED'
    record.review.job = record.job
    return HttpResponse.json(record.job)
  }),
  http.post('*/api/exam-imports/:jobId/publish', ({ params }) => {
    const record = mockExamJobs.get(String(params.jobId))
    if (!record) return notFound()
    if (record.job.status !== 'VERIFIED') return HttpResponse.json({ title: 'Đề phải được xác nhận trước khi xuất bản.' }, { status: 409 })
    record.job.status = 'PUBLISHED'
    record.review.job = record.job
    return HttpResponse.json({ assignmentId: publishMockAssignment(record), status: 'PUBLISHED' as const })
  }),
]

