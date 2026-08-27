import { Alert, Button, Spin } from 'antd'
import {
  ArrowLeftOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  MinusOutlined,
  StarOutlined,
  TrophyOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { getStudentAttemptResult, studentAttemptKeys } from '../../api/studentAttempts.api'
import '../../submissions.css'

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remSecs = seconds % 60
  return `${minutes} phút ${remSecs} giây`
}

export default function StudentAttemptResultPage() {
  const { attemptId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? ''
  const navigate = useNavigate()

  const query = useQuery({
    queryKey: studentAttemptKeys.result(attemptId),
    queryFn: () => getStudentAttemptResult(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
  })

  if (query.isLoading) {
    return (
      <main className="student-attempt-error">
        <Spin size="large" />
      </main>
    )
  }

  if (query.isError || !query.data) {
    return (
      <main className="student-attempt-error">
        <Alert
          type="error"
          showIcon
          title="Không thể tải kết quả"
          description={getApiErrorMessage(query.error)}
          action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  }

  const result = query.data

  return (
    <main className="student-result-page">
      <div className="student-result-bg-circle top-left" />
      <div className="student-result-bg-circle bottom-right" />

      <div className="student-result-container">
        {/* Top Green Check Badge & Sparkles */}
        <div className="result-icon-wrapper">
          <span className="sparkle sparkle-1">✦</span>
          <span className="sparkle sparkle-2">✦</span>
          <span className="sparkle sparkle-3">●</span>
          <span className="sparkle sparkle-4">✦</span>
          <div className="result-check-badge">
            <CheckOutlined />
          </div>
        </div>

        {/* Title & Subtitle */}
        <h1 className="result-main-title">Đã hoàn thành bài thi</h1>
        <p className="result-sub-title">{result.examTitle}</p>

        {/* Back to List Pill Button */}
        <button
          type="button"
          className="result-back-btn"
          onClick={() => navigate(studentAssignmentPath(classId))}
        >
          <ArrowLeftOutlined />
          <span>Về danh sách bài thi</span>
        </button>

        {/* Result Detail Card */}
        <div className="result-card">
          <div className="result-card-header">
            <div className="result-trophy-badge">
              <TrophyOutlined />
            </div>
            <h2>Kết quả</h2>
          </div>

          <div className="result-card-divider" />

          <div className="result-stats-grid">
            {/* Stat 1: Score */}
            <div className="result-stat-card stat-score">
              <div className="stat-icon-wrapper score-icon">
                <StarOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Điểm</span>
                <strong className="stat-value text-navy">
                  {result.score} / {result.totalScore}
                </strong>
              </div>
            </div>

            {/* Stat 2: Correct Count */}
            <div className="result-stat-card stat-correct">
              <div className="stat-icon-wrapper correct-icon">
                <CheckOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Câu đúng</span>
                <strong className="stat-value text-green">{result.correctCount}</strong>
              </div>
            </div>

            {/* Stat 3: Wrong Count */}
            <div className="result-stat-card stat-wrong">
              <div className="stat-icon-wrapper wrong-icon">
                <CloseOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Câu sai</span>
                <strong className="stat-value text-red">{result.wrongCount}</strong>
              </div>
            </div>

            {/* Stat 4: Unanswered Count */}
            <div className="result-stat-card stat-unanswered">
              <div className="stat-icon-wrapper unanswered-icon">
                <MinusOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Chưa trả lời</span>
                <strong className="stat-value text-amber">{result.unansweredCount}</strong>
              </div>
            </div>
          </div>

          <div className="result-footer-time">
            <ClockCircleOutlined />
            <span>
              Thời gian làm bài: <strong>{formatDuration(result.durationSeconds)}</strong>
            </span>
          </div>
        </div>
      </div>
    </main>
  )
}
