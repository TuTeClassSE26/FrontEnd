import { useEffect } from 'react'
import {
  ArrowLeftOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  MinusOutlined,
  StarOutlined,
  TrophyOutlined,
} from '@ant-design/icons'
import type { StudentAttemptResultResponse } from '../../../types/studentAttemptApi.types'

interface Props {
  result: StudentAttemptResultResponse
  onBack: () => void
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remSecs = seconds % 60
  return `${minutes} phút ${remSecs} giây`
}

export function StudentAttemptResultScreen({ result, onBack }: Props) {
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
  }, [])

  const statusLower = result.status.trim().toLowerCase()
  const isGraded = statusLower === 'graded' || statusLower === 'completed'
  const allowViewScore = result.allowViewScore !== false
  const allStudentsCompleted = result.allStudentsCompleted !== false

  const canShowResultCard = isGraded && allowViewScore && allStudentsCompleted

  let messageNotice: string | null = null
  if (!allStudentsCompleted) {
    messageNotice = 'Bài làm đã được ghi nhận. Kết quả và điểm số chi tiết sẽ được hiển thị khi tất cả học sinh trong lớp hoàn thành bài thi.'
  } else if (!allowViewScore) {
    messageNotice = 'Bài làm đã được ghi nhận. Điểm số hiện đang tạm ẩn theo thiết lập của giáo viên.'
  } else if (!isGraded) {
    messageNotice = 'Bài làm đang chờ giáo viên chấm.'
  }

  const submitReasonMap: Record<string, string> = {
    STUDENT_SUBMIT: 'Học sinh chủ động nộp bài',
    TIME_EXPIRED: 'Hết thời gian làm bài',
    ANTI_CHEAT_VIOLATION: 'Tự động nộp bài do vi phạm quy chế thi',
  }

  const showSubmitReason = Boolean(result.submitReason && result.submitReason !== 'STUDENT_SUBMIT')
  const submitReasonText = result.submitReason ? submitReasonMap[result.submitReason] ?? null : null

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
        <h1 className="result-main-title">{canShowResultCard ? 'Đã hoàn thành bài làm' : 'Đã nộp bài'}</h1>
        <p className="result-sub-title">{result.examTitle}</p>

        {showSubmitReason && submitReasonText && (
          <p className="result-pending-message" style={{ color: '#d46b08', fontWeight: 600 }}>
            Lý do nộp: {submitReasonText}
            {Boolean(result.violationCount) && ` (Số vi phạm: ${result.violationCount})`}
          </p>
        )}


        {messageNotice && <p className="result-pending-message">{messageNotice}</p>}

        {/* Back to List Pill Button */}
        <button
          type="button"
          className="result-back-btn"
          onClick={onBack}
        >
          <ArrowLeftOutlined />
          <span>Về danh sách bài thi</span>
        </button>

        {/* Result Detail Card */}
        {canShowResultCard && <div className="result-card">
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
                  {result.score ?? '—'} / {result.totalScore ?? '—'}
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
                <strong className="stat-value text-green">{result.correctCount ?? '—'}</strong>
              </div>
            </div>

            {/* Stat 3: Wrong Count */}
            <div className="result-stat-card stat-wrong">
              <div className="stat-icon-wrapper wrong-icon">
                <CloseOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Câu sai</span>
                <strong className="stat-value text-red">{result.wrongCount ?? '—'}</strong>
              </div>
            </div>

            {/* Stat 4: Unanswered Count */}
            <div className="result-stat-card stat-unanswered">
              <div className="stat-icon-wrapper unanswered-icon">
                <MinusOutlined />
              </div>
              <div className="stat-info">
                <span className="stat-label">Chưa trả lời</span>
                <strong className="stat-value text-amber">{result.unansweredCount ?? '—'}</strong>
              </div>
            </div>
          </div>

          <div className="result-footer-time">
            <ClockCircleOutlined />
            <span>
              Thời gian làm bài: <strong>{result.durationSeconds == null ? '—' : formatDuration(result.durationSeconds)}</strong>
            </span>
          </div>
        </div>}
      </div>
    </main>
  )
}
