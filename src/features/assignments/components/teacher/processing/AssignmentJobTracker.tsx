import { useEffect, useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { Button, Progress, Tooltip, message } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  FileSearchOutlined,
  LeftOutlined,
  LoadingOutlined,
  MinusOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { teacherAssignmentImportPath, teacherAssignmentWorkflowPath } from '@/shared/constants/routes'
import { assignmentImportApi } from '../../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../../../hooks/assignmentQueryKeys'
import { useTrackedAssignmentImportJobs } from '../../../hooks/teacher/useAssignmentProcessing'
import {
  markAssignmentImportJobNotified,
  removeTrackedAssignmentImportJob,
} from '../../../services/assignmentImportJobStorage'
import type { AssignmentImportJob, AssignmentImportStage } from '../../../types/assignmentImport.types'
import '../assignment-workflow.css'

const stageLabels: Record<AssignmentImportStage, string> = {
  UPLOAD: 'Đã tải tài liệu',
  QUEUED: 'Đang chờ xử lý',
  PREVIEW: 'Đang tạo bản xem trước',
  EXTRACTION: 'Đang trích xuất nội dung',
  AI_PROCESSING: 'AI đang phân tích câu hỏi',
  VALIDATION: 'Đang kiểm tra kết quả',
  COMPLETED: 'Đã xử lý xong',
}

function isProcessing(job?: AssignmentImportJob) {
  return job?.status === 'UPLOADING' || job?.status === 'QUEUED' || job?.status === 'PROCESSING'
}

export function AssignmentJobTracker() {
  const trackedJobs = useTrackedAssignmentImportJobs()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [messageApi, contextHolder] = message.useMessage()
  const [minimized, setMinimized] = useState(false)
  const queries = useQueries({
    queries: trackedJobs.map((tracked) => ({
      queryKey: assignmentQueryKeys.importJob(tracked.jobId),
      queryFn: () => assignmentImportApi.getJob(tracked.jobId, tracked),
      refetchInterval: (query: { state: { data?: AssignmentImportJob } }) => isProcessing(query.state.data) ? 2_000 : false,
      retry: false,
    })),
  })

  useEffect(() => {
    queries.forEach((query, index) => {
      const tracked = trackedJobs[index]
      if (!tracked) return
      if (query.isError && isAxiosError(query.error) && [403, 404].includes(query.error.response?.status ?? 0)) {
        removeTrackedAssignmentImportJob(tracked.jobId)
        void messageApi.warning(`Không thể tiếp tục theo dõi đề “${tracked.examName}”.`)
        return
      }
      const job = query.data
      if (!job || tracked.lastNotifiedStatus === job.status) return
      if (job.status === 'REVIEW_REQUIRED') {
        void messageApi.success(`Đề “${job.examName}” đã sẵn sàng để kiểm tra.`)
        markAssignmentImportJobNotified(job.jobId, job.status)
        setMinimized(false)
      } else if (job.status === 'FAILED') {
        void messageApi.error(`Tạo đề “${job.examName}” không thành công.`)
        markAssignmentImportJobNotified(job.jobId, job.status)
        setMinimized(false)
      } else if (job.status === 'VERIFIED') {
        void messageApi.success(`Đề “${job.examName}” đã được xác nhận và có thể xuất bản.`)
        markAssignmentImportJobNotified(job.jobId, job.status)
      } else if (job.status === 'PUBLISHED') {
        void queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(job.classId) })
        removeTrackedAssignmentImportJob(job.jobId)
        void messageApi.success(`Đã xuất bản bài tập “${job.examName}”.`)
      }
    })
  }, [messageApi, queries, queryClient, trackedJobs])

  const entries = useMemo(() => trackedJobs.map((tracked, index) => ({ tracked, query: queries[index] })), [queries, trackedJobs])
  const latest = entries.find(({ tracked }) => !location.pathname.includes(`/imports/${encodeURIComponent(tracked.jobId)}`))
  if (!latest) return contextHolder

  const job = latest.query.data
  const isFailed = job?.status === 'FAILED'
  const isReady = job?.status === 'REVIEW_REQUIRED' || job?.status === 'VERIFIED'
  const destination = isFailed
    ? teacherAssignmentImportPath(latest.tracked.classId)
    : teacherAssignmentWorkflowPath(latest.tracked.jobId, latest.tracked.classId)
  const statusLabel = isFailed
    ? job?.errorMessage ?? 'Quá trình xử lý đã thất bại.'
    : isReady
      ? 'Đề đã sẵn sàng để kiểm tra'
      : job
        ? stageLabels[job.currentStage]
        : 'Đang kết nối tiến trình...'
  const shellClass = [
    'teacher-exam-job-tracker-shell',
    minimized ? 'is-minimized' : '',
    isReady ? 'is-ready' : '',
    isFailed ? 'is-failed' : '',
  ].filter(Boolean).join(' ')
  const panelClass = [
    'teacher-exam-job-tracker',
    isReady ? 'is-ready' : '',
    isFailed ? 'is-failed' : '',
  ].filter(Boolean).join(' ')

  return (
    <>
      {contextHolder}
      <div className={shellClass} aria-live="polite">
        <Tooltip title={minimized ? `${latest.tracked.examName} — ${statusLabel}. Bấm để mở lại.` : 'Thu nhỏ thông báo'}>
          <button
            type="button"
            className="teacher-exam-job-tracker__toggle"
            aria-label={minimized ? 'Mở lại thông báo đề đang xử lý' : 'Thu nhỏ thông báo'}
            onClick={() => setMinimized((value) => !value)}
          >
            {minimized ? <LeftOutlined /> : <MinusOutlined />}
            {minimized && trackedJobs.length > 1 && (
              <em className="teacher-exam-job-tracker__badge">{trackedJobs.length}</em>
            )}
            {minimized && !isFailed && !isReady && (
              <span className="teacher-exam-job-tracker__pulse" aria-hidden />
            )}
          </button>
        </Tooltip>

        {!minimized && (
          <aside className={panelClass}>
            <div className="teacher-exam-job-tracker__icon">
              {isFailed ? <CloseCircleFilled /> : isReady ? <CheckCircleFilled /> : latest.query.isLoading ? <LoadingOutlined spin /> : <FileSearchOutlined />}
            </div>
            <div className="teacher-exam-job-tracker__body">
              <div className="teacher-exam-job-tracker__title">
                <strong>{latest.tracked.examName}</strong>
                {trackedJobs.length > 1 && <span>+{trackedJobs.length - 1} đề khác</span>}
              </div>
              <p>{statusLabel}</p>
              {!isFailed && !isReady && <Progress percent={job?.progress ?? 0} showInfo={false} size="small" strokeColor="#ff5d13" />}
            </div>
            <Button type="text" onClick={() => navigate(destination)}>
              {isFailed ? 'Thử lại' : isReady ? 'Kiểm tra đề' : 'Xem tiến độ'} <RightOutlined />
            </Button>
          </aside>
        )}
      </div>
    </>
  )
}
