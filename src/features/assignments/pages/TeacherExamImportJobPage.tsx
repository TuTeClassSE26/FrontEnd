import { Alert, Button, Skeleton, message } from 'antd'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { ROUTES, teacherAssignmentImportPath } from '@/shared/constants/routes'
import { ExamImportProcessing } from '../components/exam-import/ExamImportProcessing'
import { ExamImportReview } from '../components/exam-import/ExamImportReview'
import { useExamImportJob, useExamImportReview, usePublishExamImport, useRememberExamImportJob, useUpdateExamQuestion, useVerifyExamImport } from '../hooks/useExamImport'
import type { UpdateExamQuestionInput } from '../types/examImport.types'
import '../components/exam-import/exam-import.css'

export default function TeacherExamImportJobPage() {
  const { jobId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const classId = searchParams.get('classId') ?? undefined
  const jobQuery = useExamImportJob(jobId, false)
  useRememberExamImportJob(jobQuery.data)
  const reviewEnabled = Boolean(jobQuery.data && ['REVIEW_REQUIRED', 'VERIFIED', 'PUBLISHED'].includes(jobQuery.data.status))
  const reviewQuery = useExamImportReview(jobId, reviewEnabled)
  const updateMutation = useUpdateExamQuestion(jobId)
  const verifyMutation = useVerifyExamImport(jobId)
  const publishMutation = usePublishExamImport(jobId, classId)
  const backToUpload = () => navigate(teacherAssignmentImportPath(classId))
  const backToAssignments = () => navigate(`${ROUTES.teacherAssignments}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`)

  if (jobQuery.isLoading || (reviewEnabled && reviewQuery.isLoading)) {
    return <main className="teacher-exam-import"><Skeleton active paragraph={{ rows: 12 }} /></main>
  }
  if (jobQuery.isError || !jobQuery.data) {
    return <main className="teacher-exam-import teacher-exam-import--state"><Alert type="error" showIcon message="Không thể tải tiến trình xử lý" description={getApiErrorMessage(jobQuery.error)} action={<Button onClick={() => void jobQuery.refetch()}>Thử lại</Button>} /></main>
  }
  if (jobQuery.data.status === 'QUEUED' || jobQuery.data.status === 'PROCESSING' || jobQuery.data.status === 'FAILED') {
    return <ExamImportProcessing job={jobQuery.data} onBack={backToUpload} onContinue={backToAssignments} />
  }
  if (reviewQuery.isError || !reviewQuery.data) {
    return <main className="teacher-exam-import teacher-exam-import--state"><Alert type="error" showIcon message="Không thể tải dữ liệu review" description={getApiErrorMessage(reviewQuery.error)} action={<Button onClick={() => void reviewQuery.refetch()}>Thử lại</Button>} /></main>
  }

  const verify = async () => {
    try { await verifyMutation.mutateAsync(); void message.success('Đề đã được xác nhận.') }
    catch (error) { void message.error(getApiErrorMessage(error, 'Không thể xác nhận đề.')) }
  }
  const publish = async () => {
    try { await publishMutation.mutateAsync(); void message.success('Đã xuất bản bài tập.'); backToAssignments() }
    catch (error) { void message.error(getApiErrorMessage(error, 'Không thể xuất bản bài tập.')) }
  }
  const save = (questionId: string, input: UpdateExamQuestionInput) => updateMutation.mutateAsync({ questionId, input }).then(() => undefined)

  return (
    <ExamImportReview
      review={reviewQuery.data}
      status={jobQuery.data.status}
      isSaving={updateMutation.isPending}
      isVerifying={verifyMutation.isPending}
      isPublishing={publishMutation.isPending}
      onBack={backToAssignments}
      onSave={save}
      onVerify={verify}
      onPublish={publish}
    />
  )
}
