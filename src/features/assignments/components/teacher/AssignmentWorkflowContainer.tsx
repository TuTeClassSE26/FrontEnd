import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { Alert, Button, Skeleton, Steps } from 'antd'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useClassSettingsQuery, useTeacherClasses } from '@/features/classes'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useAssignmentProcessing, useRememberAssignmentImportJob } from '../../hooks/teacher/useAssignmentProcessing'
import { useAssignmentReview } from '../../hooks/teacher/useAssignmentReview'
import { removeTrackedAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import type { AssignmentImportStatus } from '../../types/assignmentImport.types'
import { AssignmentEditorContainer } from './editor/AssignmentEditorContainer'
import type { SaveAllAssignmentDrafts } from './editor/AssignmentEditorScreen'
import { AssignmentSettingsContainer } from './settings/AssignmentSettingsContainer'
import './assignment-workflow.css'

export type AssignmentWorkflowStep = 'editor' | 'settings'

export function resolveAssignmentWorkflowStep(status: AssignmentImportStatus, requested: string | null): AssignmentWorkflowStep | null {
  if (status === 'UPLOADING' || status === 'QUEUED' || status === 'PROCESSING' || status === 'FAILED') return null
  if (status === 'REVIEW_REQUIRED') {
    if (requested === 'review' || requested === 'publication') return 'settings'
    if (requested === 'preview') return 'editor'
    return requested === 'settings' ? 'settings' : 'editor'
  }
  if (status === 'VERIFIED') return 'settings'
  return null
}

interface AssignmentWorkflowContainerProps {
  jobId: string
  requestedClassId?: string
  requestedStep: string | null
  onStepChange: (step: AssignmentWorkflowStep, replace?: boolean) => void
  onBackToUpload: (classId?: string) => void
  onBackToAssignments: (classId?: string) => void
}

function isUsableClassName(value: string | null | undefined, classId: string) {
  if (!value?.trim() || value.trim() === classId) return false
  return !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value.trim())
}

export function AssignmentWorkflowContainer(props: AssignmentWorkflowContainerProps) {
  const jobQuery = useAssignmentProcessing(props.jobId)
  useRememberAssignmentImportJob(jobQuery.data)
  const reviewEnabled = Boolean(jobQuery.data && ['REVIEW_REQUIRED', 'VERIFIED', 'PUBLISHED'].includes(jobQuery.data.status))
  const reviewQuery = useAssignmentReview(props.jobId, reviewEnabled)
  const classesQuery = useTeacherClasses()
  const workflowClassId = jobQuery.data?.classId.trim() || props.requestedClassId?.trim() || ''
  const classDetailQuery = useClassSettingsQuery(workflowClassId || undefined)
  const saveAllDraftsRef = useRef<SaveAllAssignmentDrafts | null>(null)
  const [isSavingAll, setIsSavingAll] = useState(false)
  const step = jobQuery.data ? resolveAssignmentWorkflowStep(jobQuery.data.status, props.requestedStep) : null
  const registerSaveAll = useCallback((handler: SaveAllAssignmentDrafts | null) => {
    saveAllDraftsRef.current = handler
  }, [])
  const ignoreDirtyChange = useCallback(() => undefined, [])

  useEffect(() => {
    if (step && step !== props.requestedStep) props.onStepChange(step, true)
  }, [props.onStepChange, props.requestedStep, step])

  useEffect(() => {
    const job = jobQuery.data
    if (!job) return
    if (job.status === 'UPLOADING' || job.status === 'QUEUED' || job.status === 'PROCESSING' || job.status === 'PUBLISHED') {
      props.onBackToAssignments(job.classId.trim() || props.requestedClassId?.trim())
    } else if (job.status === 'FAILED') {
      props.onBackToUpload(job.classId.trim() || props.requestedClassId?.trim())
    }
  }, [jobQuery.data, props.onBackToAssignments, props.onBackToUpload, props.requestedClassId])

  useEffect(() => {
    if (!reviewQuery.data || !jobQuery.data || !['REVIEW_REQUIRED', 'VERIFIED'].includes(jobQuery.data.status)) return
    removeTrackedAssignmentImportJob(props.jobId)
  }, [jobQuery.data, props.jobId, reviewQuery.data])

  if (jobQuery.isLoading || (reviewEnabled && reviewQuery.isLoading)) return <main className="teacher-assignment-workflow teacher-exam-import"><Skeleton active paragraph={{ rows: 12 }} /></main>
  if (jobQuery.isError || !jobQuery.data) return <main className="teacher-assignment-workflow teacher-exam-import teacher-exam-import--state"><Alert type="error" showIcon message="Không thể tải tiến trình xử lý" description={getApiErrorMessage(jobQuery.error)} action={<Button onClick={() => void jobQuery.refetch()}>Thử lại</Button>} /></main>
  const job = jobQuery.data
  if (!step) return null
  if (reviewQuery.isError || !reviewQuery.data) return <main className="teacher-assignment-workflow teacher-exam-import teacher-exam-import--state"><Alert type="error" showIcon message="Không thể tải dữ liệu đề" description={getApiErrorMessage(reviewQuery.error)} action={<Button onClick={() => void reviewQuery.refetch()}>Thử lại</Button>} /></main>

  const review = reviewQuery.data
  const classFromList = classDetailQuery.data?.className ?? classesQuery.data?.find((item) => item.classId === workflowClassId)?.className
  const className = classesQuery.isLoading
    ? 'Đang tải tên lớp…'
    : isUsableClassName(classFromList, workflowClassId)
      ? classFromList!
      : isUsableClassName(review.className, workflowClassId) ? review.className : 'Lớp đã chọn'

  const changeStep = async (next: AssignmentWorkflowStep) => {
    if (next === step || (job.status === 'VERIFIED' && next === 'editor')) return
    if (step === 'editor' && next === 'settings') {
      if (isSavingAll) return
      setIsSavingAll(true)
      const saved = await (saveAllDraftsRef.current?.() ?? Promise.resolve(true))
      setIsSavingAll(false)
      if (!saved) return
    }
    props.onStepChange(next)
  }

  const renderShell = (content: ReactNode, actions: { leading?: ReactNode; trailing: ReactNode }) => <main className={`teacher-assignment-workflow teacher-exam-import teacher-exam-import--review${step === 'settings' ? ' teacher-exam-import--settings' : ''}`}>
    <header className="teacher-exam-import__review-head">
      <button type="button" aria-label="Quay lại danh sách bài tập" onClick={() => props.onBackToAssignments(workflowClassId || undefined)}><ArrowLeftOutlined /></button>
      <div className="teacher-assignment-workflow__heading"><h1 title={review.job.examName}>{review.job.examName}</h1><p title={`${className} · ${classDetailQuery.data?.subject.subjectName ?? review.subjectName} · ${review.originalFileName}`}>{className} · {(classDetailQuery.data?.subject.subjectName ?? review.subjectName) || 'Môn học'} · {review.originalFileName || 'Tệp đề gốc'}</p></div>
      <div className="teacher-assignment-workflow__controls">
        <div className="teacher-assignment-workflow__leading-action">{actions.leading}</div>
        <Steps size="small" className="teacher-assignment-workflow__steps" current={step === 'editor' ? 0 : 1} items={[
          { title: 'Chỉnh sửa đề', disabled: job.status === 'VERIFIED', onClick: () => void changeStep('editor') },
          { title: 'Thiết lập & xuất bản', onClick: () => void changeStep('settings') },
        ]} />
        <div className="teacher-assignment-workflow__header-actions">{actions.trailing}</div>
      </div>
    </header>
    {content}
  </main>

  if (step === 'editor') return renderShell(
    <AssignmentEditorContainer jobId={props.jobId} review={review} onDirtyChange={ignoreDirtyChange} onRegisterSaveAll={registerSaveAll} />,
    { trailing: <Button type="primary" icon={<ArrowRightOutlined />} iconPosition="end" loading={isSavingAll} onClick={() => void changeStep('settings')}>Tiếp: Thiết lập bài tập</Button> },
  )

  return <AssignmentSettingsContainer
    key={props.jobId}
    jobId={props.jobId}
    status={job.status}
    review={review}
    classId={workflowClassId}
    className={className}
    subjectName={(classDetailQuery.data?.subject.subjectName ?? review.subjectName) || 'Môn học'}
    onBackToEditor={() => void changeStep('editor')}
    onReopened={() => props.onStepChange('editor')}
    onPublished={(classId) => props.onBackToAssignments(classId)}
    render={(screen, actions) => renderShell(screen, actions)}
  />
}
