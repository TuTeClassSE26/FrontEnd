import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { StudentLearningPathScreen } from '@/features/learning-path/components/student/StudentLearningPathScreen'
import { useStudentLearningPath } from '@/features/learning-path/hooks/useStudentLearningPath'
import '@/features/learning-path/pages/student-learning-path.css'
import {
  formatTimer,
  isBlankAnswerCorrect,
  normalizeMathInput,
  prettyFormatTypedMath,
} from '@/features/learning-path/utils/studentFillBlank.utils'
import {
  describeBingoLine,
  formatBingoClock,
  getBingoLines,
  getCompletedLines,
  getCorrectStreak,
} from '@/features/learning-path/utils/studentBingo.utils'
import {
  StreakFireBadge,
  syncStudentLoginStreak,
} from '@/shared/components/gamification'

/** The game screens on the demo data (the page itself now plays real API data, see student-learning-path-game-live.test). */
function StudentLearningPathPage() {
  const flow = useStudentLearningPath()
  return <StudentLearningPathScreen flow={flow} onNavigateAssignments={() => undefined} />
}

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

    it('launches Bingo game, answers questions, celebrates row bingo, and turns line to star tiles', () => {
      render(
        <MemoryRouter>
          <StudentLearningPathPage />
        </MemoryRouter>,
      )

      // Enter Stage Detail
      fireEvent.click(screen.getByRole('button', { name: /Tuần 1: Củng cố nền tảng/i }))

      // Open Bingo task from stage quick actions
      fireEvent.click(screen.getByRole('button', { name: /Mở nhiệm vụ Vận dụng Bingo/i }))
      expect(screen.getByRole('dialog', { name: /Nhiệm vụ Vận dụng Bingo/i })).toBeInTheDocument()

      // The 5x5 board is rendered with BINGO title and question 24 active
      expect(screen.getByRole('region', { name: /Bảng Bingo/i })).toBeInTheDocument()
      expect(screen.getByText(/Câu 24 \/ 24/i)).toBeInTheDocument()

      // Question 24 is already answered in seed (option B) and shows Solution
      expect(screen.getByText(/Lời giải/i)).toBeInTheDocument()
      expect(screen.getByText(/Áp dụng hằng đẳng thức hiệu hai bình phương/i)).toBeInTheDocument()

      // Open an unanswered cell (e.g. Cell 2, question 3)
      fireEvent.click(screen.getByRole('button', { name: /Ô 2: chưa trả lời/i }))
      expect(screen.getByText(/Khai triển biểu thức/i)).toBeInTheDocument()

      // Select option B (correct for question 2: (2x - 1)^2 = 4x^2 - 4x + 1)
      fireEvent.click(screen.getByRole('button', { name: /Đáp án B/i }))
      expect(screen.getByText(/Chính xác!/i)).toBeInTheDocument()

      // Answer Cell 3 (index 2): correct is C (10201)
      fireEvent.click(screen.getByRole('button', { name: /Ô 3: chưa trả lời/i }))
      fireEvent.click(screen.getByRole('button', { name: /Đáp án C/i }))

      // Answer Cell 4 (index 3): correct is D ((x-4)(x+4)) -> completes Row 1 (cells 1,2,3,4,5)!
      fireEvent.click(screen.getByRole('button', { name: /Ô 4: chưa trả lời/i }))
      fireEvent.click(screen.getByRole('button', { name: /Đáp án D/i }))

      // Bingo celebration modal pops up!
      expect(screen.getByRole('dialog', { name: /Chúc mừng đạt Bingo/i })).toBeInTheDocument()
      expect(screen.getByText(/Bạn đã hoàn thành 1 hàng ngang!/i)).toBeInTheDocument()
      expect(screen.getByText(/\+50/i)).toBeInTheDocument()
      expect(screen.getAllByText(/Số lần Bingo/i).length).toBeGreaterThan(0)

      // Close celebration modal by clicking "Tuyệt vời!"
      fireEvent.click(screen.getByRole('button', { name: /Tuyệt vời!/i }))
      expect(screen.queryByRole('dialog', { name: /Chúc mừng đạt Bingo/i })).not.toBeInTheDocument()

      // Row 1 tiles are now converted to glowing golden star tiles
      const starTiles = document.querySelectorAll('.slp-bingo-tile--star')
      expect(starTiles.length).toBe(5)
    })
  })

  describe('Bingo game rules and line completion calculations', () => {
    it('accurately computes 12 win lines on 5x5 board and detects row, column, diagonal bingo', () => {
      const lines = getBingoLines(5)
      expect(lines).toHaveLength(12) // 5 rows + 5 columns + 2 diagonals

      expect(describeBingoLine('row')).toBe('hàng ngang')
      expect(describeBingoLine('column')).toBe('cột dọc')
      expect(describeBingoLine('diagonal')).toBe('đường chéo')
      expect(formatBingoClock(78)).toBe('01:18')

      // Completed row 1 (cells 0, 1, 2, 3, 4)
      const answersRow0: Record<number, { selectedKey: 'A'; correct: boolean; seconds: number }> = {
        0: { selectedKey: 'A', correct: true, seconds: 10 },
        1: { selectedKey: 'A', correct: true, seconds: 10 },
        2: { selectedKey: 'A', correct: true, seconds: 10 },
        3: { selectedKey: 'A', correct: true, seconds: 10 },
        4: { selectedKey: 'A', correct: true, seconds: 10 },
      }
      const completed = getCompletedLines(lines, answersRow0, 12)
      expect(completed).toHaveLength(1)
      expect(completed[0].id).toBe('row-0')

      // Main diagonal (cells 0, 6, 12 [FREE], 18, 24)
      const answersDiag: Record<number, { selectedKey: 'A'; correct: boolean; seconds: number }> = {
        0: { selectedKey: 'A', correct: true, seconds: 10 },
        6: { selectedKey: 'A', correct: true, seconds: 10 },
        18: { selectedKey: 'A', correct: true, seconds: 10 },
        24: { selectedKey: 'A', correct: true, seconds: 10 },
      }
      const completedDiag = getCompletedLines(lines, answersDiag, 12)
      expect(completedDiag).toHaveLength(1)
      expect(completedDiag[0].id).toBe('diag-main')

      // False when one cell in line is wrong
      const answersWithWrong = {
        ...answersDiag,
        18: { selectedKey: 'A' as const, correct: false, seconds: 10 },
      }
      expect(getCompletedLines(lines, answersWithWrong, 12)).toHaveLength(0)

      // Streak calculation
      expect(getCorrectStreak([0, 1, 2], answersRow0)).toBe(3)
      expect(getCorrectStreak([0, 18, 24], answersWithWrong)).toBe(1)
    })
  })
})
