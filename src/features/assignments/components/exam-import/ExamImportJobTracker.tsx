import { useEffect, useMemo } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { Button, Progress, message } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  FileSearchOutlined,
  LoadingOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { teacherAssignmentImportPath, teacherExamImportJobPath } from '@/shared/constants/routes'
import { examImportsApi } from '../../api/examImports.api'
import { assignmentQueryKeys } from '../../hooks/assignmentQueryKeys'
import { useTrackedExamImportJobs } from '../../hooks/useExamImport'
import {
  markExamImportJobNotified,
  removeTrackedExamImportJob,
} from '../../services/examImportJobStorage'
import type { ExamImportJob, ExamImportStage } from '../../types/examImport.types'
import './exam-import.css'

const stageLabels: Record<ExamImportStage, string> = {
  UPLOAD: 'Đã tải tài liệu',
  QUEUED: 'Đang chờ xử lý',
  PREVIEW: 'Đang tạo bản xem trước',
  EXTRACTION: 'Đang trích xuất nội dung',
  AI_PROCESSING: 'AI đang phân tích câu hỏi',
  VALIDATION: 'Đang kiểm tra kết quả',
  COMPLETED: 'Đã xử lý xong',
}

function isProcessing(job?: ExamImportJob) {
  return job?.status === 'QUEUED' || job?.status === 'PROCESSING'
}

export function ExamImportJobTracker() {
  const trackedJobs = useTrackedExamImportJobs()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [messageApi, contextHolder] = message.useMessage()
  const queries = useQueries({
    queries: trackedJobs.map((tracked) => ({
      queryKey: assignmentQueryKeys.importJob(tracked.jobId),
      queryFn: () => examImportsApi.getJob(tracked.jobId),
      refetchInterval: (query: { state: { data?: ExamImportJob } }) => isProcessing(query.state.data) ? 2_000 : false,
      retry: false,
    })),
  })

  useEffect(() => {
    queries.forEach((query, index) => {
      const tracked = trackedJobs[index]
      if (!tracked) return
      if (query.isError && isAxiosError(query.error) && [403, 404].includes(query.error.response?.status ?? 0)) {
        removeTrackedExamImportJob(tracked.jobId)
        void messageApi.warning(`Không thể tiếp tục theo dõi đề “${tracked.examName}”.`)
        return
      }
      const job = query.data
      if (!job || tracked.lastNotifiedStatus === job.status) return
      if (job.status === 'REVIEW_REQUIRED') {
        void messageApi.success(`Đề “${job.examName}” đã sẵn sàng để kiểm tra.`)
        markExamImportJobNotified(job.jobId, job.status)
      } else if (job.status === 'FAILED') {
        void messageApi.error(`Tạo đề “${job.examName}” không thành công.`)
        markExamImportJobNotified(job.jobId, job.status)
      } else if (job.status === 'VERIFIED') {
        void messageApi.success(`Đề “${job.examName}” đã được xác nhận và có thể xuất bản.`)
        markExamImportJobNotified(job.jobId, job.status)
      } else if (job.status === 'PUBLISHED') {
        void queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(job.classId) })
        removeTrackedExamImportJob(job.jobId)
        void messageApi.success(`Đã xuất bản bài tập “${job.examName}”.`)
      }
    })
  }, [messageApi, queries, queryClient, trackedJobs])

  const entries = useMemo(() => trackedJobs.map((tracked, index) => ({ tracked, query: queries[index] })), [queries, trackedJobs])
  const latest = entries[0]
  if (!latest) return contextHolder

  const job = latest.query.data
  const isFailed = job?.status === 'FAILED'
  const isReady = job?.status === 'REVIEW_REQUIRED' || job?.status === 'VERIFIED'
  const destination = isFailed
    ? teacherAssignmentImportPath(latest.tracked.classId)
    : teacherExamImportJobPath(latest.tracked.jobId, latest.tracked.classId)
  const isOnCurrentJob = location.pathname.includes(`/imports/${encodeURIComponent(latest.tracked.jobId)}`)

  return (
    <>
      {contextHolder}
      <aside className={`teacher-exam-job-tracker${isReady ? ' is-ready' : ''}${isFailed ? ' is-failed' : ''}`} aria-live="polite">
        <div className="teacher-exam-job-tracker__icon">
          {isFailed ? <CloseCircleFilled /> : isReady ? <CheckCircleFilled /> : latest.query.isLoading ? <LoadingOutlined spin /> : <FileSearchOutlined />}
        </div>
        <div className="teacher-exam-job-tracker__body">
          <div className="teacher-exam-job-tracker__title">
            <strong>{latest.tracked.examName}</strong>
            {trackedJobs.length > 1 && <span>+{trackedJobs.length - 1} đề khác</span>}
          </div>
          <p>{isFailed ? job?.errorMessage ?? 'Quá trình xử lý đã thất bại.' : isReady ? 'Đề đã sẵn sàng để kiểm tra' : job ? stageLabels[job.currentStage] : 'Đang kết nối tiến trình...'}</p>
          {!isFailed && !isReady && <Progress percent={job?.progress ?? 0} showInfo={false} size="small" strokeColor="#ff5d13" />}
        </div>
        <Button type="text" disabled={isOnCurrentJob} onClick={() => navigate(destination)}>
          {isFailed ? 'Thử lại' : isOnCurrentJob ? 'Đang xem' : 'Xem tiến độ'} <RightOutlined />
        </Button>
      </aside>
    </>
  )
}
