import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AttemptQuestionView } from '@/features/submissions/components/student/attempt/AttemptQuestionView'
import { StudentAttemptResultScreen } from '@/features/submissions/components/student/result/StudentAttemptResultScreen'
import { useAutosaveAnswers } from '@/features/submissions/hooks/student/useAutosaveAnswers'
import { mapAttemptQuestions, mapStudentAttempt } from '@/features/submissions/services/studentAttemptMapper'
import type { StudentAttemptResponse } from '@/features/submissions/types/studentAttemptApi.types'
import { saveStudentAnswer } from '@/features/submissions/api/studentAttempts.api'
import { getAnsweredQuestionIds } from '@/features/submissions/utils/attemptAnswers'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  saveStudentAnswer: vi.fn(),
}))

vi.mock('@/features/assignments/components/teacher/editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({
    label,
    value,
    onChange,
  }: {
    label: string
    value: string
    onChange: (value: string) => void
  }) => (
    <textarea aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}))

const saveAnswer = vi.mocked(saveStudentAnswer)

const attemptResponse: StudentAttemptResponse = {
  attemptId: 'attempt-1',
  examId: 'exam-1',
  examTitle: 'Đề hỗn hợp',
  startedAt: '2026-09-05T01:00:00Z',
  expiresAt: '2026-09-05T02:00:00Z',
  durationMinutes: 60,
  status: 'InProgress',
  questions: [{
    questionId: 'essay-1',
    orderIndex: 1,
    questionType: 'ESSAY',
    content: 'Trình bày lời giải',
    score: 3,
    choices: [],
  }],
  savedAnswers: [{
    questionId: 'essay-1',
    selectedOptionId: null,
    answerText: 'Nội dung đã lưu',
  }],
}

describe('student essay flow', () => {
  beforeEach(() => {
    saveAnswer.mockReset()
    saveAnswer.mockResolvedValue({ message: 'saved' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('maps ESSAY questions and restores saved answer text', () => {
    expect(mapAttemptQuestions(attemptResponse)[0]).toMatchObject({
      questionId: 'essay-1',
      type: 'ESSAY',
      options: [],
    })
    expect(mapStudentAttempt(attemptResponse, 'class-1').answers[0]).toMatchObject({
      questionId: 'essay-1',
      optionId: null,
      answerText: 'Nội dung đã lưu',
    })
  })

  it('does not count a whitespace-only essay as answered', () => {
    expect(getAnsweredQuestionIds([{
      questionId: 'essay-1',
      optionId: null,
      answerText: '   \n ',
      savedAt: '2026-09-05T01:00:00Z',
    }])).toEqual(new Set())
    expect(getAnsweredQuestionIds([{
      questionId: 'essay-1',
      optionId: null,
      answerText: 'Có nội dung',
      savedAt: '2026-09-05T01:00:00Z',
    }])).toEqual(new Set(['essay-1']))
  })

  it('renders a controlled essay answer editor for students', () => {
    const onAnswerTextChange = vi.fn()
    render(<AttemptQuestionView
      question={mapAttemptQuestions(attemptResponse)[0]}
      answerText="Nội dung đã lưu"
      flagged={false}
      isFirst
      isLast
      onAnswer={vi.fn()}
      onAnswerTextChange={onAnswerTextChange}
      onFlag={vi.fn()}
      onPrevious={vi.fn()}
      onNext={vi.fn()}
    />)

    const input = screen.getByRole('textbox', { name: 'Câu trả lời tự luận' })
    expect(input).toHaveValue('Nội dung đã lưu')
    expect(input).toBeEnabled()
    fireEvent.change(input, { target: { value: 'Bài làm mới' } })
    expect(onAnswerTextChange).toHaveBeenCalledWith('Bài làm mới')
  })

  it('autosaves essay text without a selected option', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useAutosaveAnswers('attempt-1'))

    act(() => {
      result.current.queueSave('essay-1', { selectedOptionId: null, answerText: 'Bài làm tự luận' })
      vi.advanceTimersByTime(500)
    })
    await act(async () => { await Promise.resolve() })

    expect(saveAnswer).toHaveBeenCalledWith('attempt-1', 'essay-1', {
      selectedOptionId: null,
      answerText: 'Bài làm tự luận',
    })
  })

  it('shows only the pending-grading confirmation for a submitted essay attempt', () => {
    const { container } = render(<StudentAttemptResultScreen
      result={{ allStudentsCompleted: true, allowViewScore: true,
        attemptId: 'attempt-1',
        examId: 'exam-1',
        examTitle: 'Đề tự luận',
        status: 'Submitted',
        score: null,
        totalScore: null,
        correctCount: null,
        wrongCount: null,
        unansweredCount: null,
        totalQuestions: 1,
        startedAt: '2026-09-05T01:00:00Z',
        submittedAt: '2026-09-05T01:30:00Z',
        durationSeconds: null,
      }}
      onBack={vi.fn()}
    />)

    expect(screen.getByText('Đã nộp')).toBeInTheDocument()
    expect(screen.getByText('Bài làm đang chờ giáo viên chấm.')).toBeInTheDocument()
    expect(container.querySelector('.result-stats-grid')).not.toBeInTheDocument()
    expect(screen.queryByText('Điểm')).not.toBeInTheDocument()
  })

  it('keeps the score summary for an automatically graded MCQ attempt', () => {
    const { container } = render(<StudentAttemptResultScreen
      result={{ allStudentsCompleted: true, allowViewScore: true,
        attemptId: 'attempt-2',
        examId: 'exam-2',
        examTitle: 'Đề trắc nghiệm',
        status: 'Graded',
        score: 8,
        totalScore: 10,
        correctCount: 4,
        wrongCount: 1,
        unansweredCount: 0,
        totalQuestions: 5,
        startedAt: '2026-09-05T01:00:00Z',
        submittedAt: '2026-09-05T01:30:00Z',
        durationSeconds: 1800,
      }}
      onBack={vi.fn()}
    />)

    expect(container.querySelector('.result-stats-grid')).toBeInTheDocument()
    expect(screen.getByText('8 / 10')).toBeInTheDocument()
    expect(screen.queryByText('Bài làm đang chờ giáo viên chấm.')).not.toBeInTheDocument()
  })
})
