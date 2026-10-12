import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AntiCheatWarningDialog } from '@/features/submissions/components/student/attempt/AntiCheatWarningDialog'
import { AttemptProtectionNotice } from '@/features/submissions/components/student/attempt/AttemptProtectionNotice'
import { StudentAttemptResultScreen } from '@/features/submissions/components/student/result/StudentAttemptResultScreen'
import type { StudentAttemptResultResponse } from '@/features/submissions/types/studentAttemptApi.types'

describe('Anti-Cheat UI Components', () => {
  it('renders AntiCheatWarningDialog when warning is open', () => {
    const onConfirm = vi.fn()
    render(<AntiCheatWarningDialog open={true} violationCount={1} onConfirm={onConfirm} />)

    expect(screen.getByText(/Cảnh báo vi phạm quy chế thi/i)).toBeInTheDocument()
    expect(screen.getByText(/Số lần ghi nhận vi phạm: 1/i)).toBeInTheDocument()
  })

  it('renders AttemptProtectionNotice banner when non-fullscreen', () => {
    const onEnter = vi.fn()
    render(
      <AttemptProtectionNotice
        isFullscreen={false}
        fullscreenSupported={true}
        pendingCount={0}
        violationCount={0}
        onEnterFullscreen={onEnter}
        onRetryPending={vi.fn()}
      />,
    )

    expect(screen.getByText(/Bài thi yêu cầu chế độ toàn màn hình/i)).toBeInTheDocument()
  })

  it('renders StudentAttemptResultScreen with Vietnamese submit reason', () => {
    const mockResult: StudentAttemptResultResponse = {
      attemptId: 'att-1',
      examId: 'exam-1',
      examTitle: 'Bài thi Toán',
      status: 'Graded',
      score: 8,
      totalScore: 10,
      correctCount: 8,
      wrongCount: 2,
      unansweredCount: 0,
      totalQuestions: 10,
      startedAt: '2026-09-11T10:00:00Z',
      submittedAt: '2026-09-11T10:30:00Z',
      durationSeconds: 1800,
      sessionStatus: 'AUTO_SUBMITTED',
      submitReason: 'ANTI_CHEAT_VIOLATION',
      violationCount: 2,
    }

    render(<StudentAttemptResultScreen result={mockResult} onBack={vi.fn()} />)

    expect(screen.getByText(/Tự động nộp bài do vi phạm quy chế thi/i)).toBeInTheDocument()
    expect(screen.getByText(/Vi phạm: 2 lần/i)).toBeInTheDocument()
  })
})
