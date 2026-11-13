import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import StudentLearningPathPage from '@/features/learning-path/pages/StudentLearningPathPage'
import {
  formatTimer,
  isBlankAnswerCorrect,
  normalizeMathInput,
  prettyFormatTypedMath,
} from '@/features/learning-path/utils/studentFillBlank.utils'
import {
  StreakFireBadge,
  syncStudentLoginStreak,
} from '@/shared/components/gamification'

describe('Student Learning Path & Gamification', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  describe('Consecutive daily login streak & header badge', () => {
    it('calculates 3-day default streak, keeps same day, increments next day, and resets after skipped day', () => {
      const firstLogin = new Date(2026, 10, 10, 9, 0, 0)
      expect(syncStudentLoginStreak('student-demo', firstLogin)).toBe(3)

      // Same day login does not increment
      const sameDayLater = new Date(2026, 10, 10, 18, 30, 0)
      expect(syncStudentLoginStreak('student-demo', sameDayLater)).toBe(3)

      // Next consecutive day increments to 4
      const nextDay = new Date(2026, 10, 11, 8, 15, 0)
      expect(syncStudentLoginStreak('student-demo', nextDay)).toBe(4)

      // Skipping a day resets to 1
      const skippedDay = new Date(2026, 10, 14, 10, 0, 0)
      expect(syncStudentLoginStreak('student-demo', skippedDay)).toBe(1)
    })

    it('renders header StreakFireBadge with only fire icon and number by default (no "ngày" text)', () => {
      render(<StreakFireBadge days={3} />)
      const badge = screen.getByTitle('Chuỗi đăng nhập học tập liên tiếp: 3 ngày')
      expect(badge).toHaveTextContent('3')
      expect(badge).not.toHaveTextContent('ngày')
    })
  })

  describe('Fill-in-the-blank math utilities', () => {
    it('normalizes and validates algebraic expressions accurately', () => {
      expect(normalizeMathInput(' a^2 ')).toBe('a²')
      expect(normalizeMathInput('3a2b')).toBe('3a²b')
      expect(normalizeMathInput('a - b')).toBe('a-b')
      expect(prettyFormatTypedMath('a^2 + 3a2b')).toBe('a² + 3a²b')
      expect(formatTimer(272)).toBe('04:32')

      expect(isBlankAnswerCorrect('a^2', 'a²', ['a2', 'a^2'])).toBe(true)
      expect(isBlankAnswerCorrect('a - b', 'a – b', ['a-b', 'a - b'])).toBe(true)
      expect(isBlankAnswerCorrect('', 'a²', ['a2'])).toBe(false)
      expect(isBlankAnswerCorrect('b^3', 'a²', ['a2'])).toBe(false)
    })
  })

  describe('StudentLearningPathPage task popup and fullscreen exercises', () => {
    it('shows synced 3-day streak without goal hint and opens task info popup before entering fullscreen tasks', () => {
      render(
        <MemoryRouter>
          <StudentLearningPathPage />
        </MemoryRouter>,
      )

      // Streak card shows 3 ngày and does not show "Cố gắng thêm 2 ngày nữa"
      expect(screen.getAllByText('Chuỗi học liên tiếp').length).toBeGreaterThan(0)
      expect(screen.getAllByText('3 ngày').length).toBeGreaterThan(0)
      expect(screen.queryByText(/Cố gắng thêm 2 ngày nữa/i)).not.toBeInTheDocument()

      // Enter Stage Detail view by clicking stage 1 on the island map
      fireEvent.click(screen.getByRole('button', { name: /Tuần 1: Củng cố nền tảng/i }))

      // Click a task node on the stage trail map to open the Task Info Popup
      fireEvent.click(screen.getByRole('button', { name: /Xem thông tin & Bắt đầu làm bài/i }))
      expect(screen.getByRole('dialog', { name: /Thông tin nhiệm vụ/i })).toBeInTheDocument()

      // Switch directly to Fill-in-the-blank task from quick actions
      fireEvent.click(screen.getByRole('button', { name: /Mở nhiệm vụ Điền vào ô trống/i }))
      expect(
        screen.getByRole('dialog', { name: /Nhiệm vụ Điền vào ô trống/i }),
      ).toBeInTheDocument()

      // Cannot submit while blanks are empty
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra kết quả/i }))
      expect(
        screen.getByText(/Điều kiện hoàn thành: Học sinh phải trả lời tất cả câu hỏi/i),
      ).toBeInTheDocument()

      // Fill all blanks via the sample quick-fill button and check results
      fireEvent.click(screen.getByRole('button', { name: /Điền nhanh đáp án mẫu/i }))
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra kết quả/i }))
      expect(
        screen.getByRole('button', { name: /Nhiệm vụ củng cố: Đúng \/ Sai/i }),
      ).toBeInTheDocument()

      // Proceed to True/False consolidation
      fireEvent.click(screen.getByRole('button', { name: /Nhiệm vụ củng cố: Đúng \/ Sai/i }))
      expect(
        screen.getByText(/Khai triển \(x \+ 2\)³ ta được kết quả là/i),
      ).toBeInTheDocument()

      // Attempting to check before answering all True/False questions shows warning
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra kết quả/i }))
      expect(
        screen.getByText(/Còn 3 nhận định chưa chọn Đúng\/Sai/i),
      ).toBeInTheDocument()
    })
  })
})
