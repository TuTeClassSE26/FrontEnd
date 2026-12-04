import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { QuestionTagEditor, QuestionTagSummary } from '@/features/assignments/components/teacher/editor/QuestionTagEditor'
import type { AssignmentQuestionDraft } from '@/features/assignments/types/assignmentQuestion.types'

vi.mock('@/features/curriculum/curriculum.api', () => ({
  curriculumApi: {
    getTree: vi.fn(async () => ({
      textbookSeriesId: 'series-1',
      seriesName: 'Cánh diều',
      programLabel: null,
      chapters: [{
        nodeId: 'chapter-1',
        name: 'Chương 1',
        sortOrder: 1,
        lessons: [{
          nodeId: 'lesson-1',
          name: 'Bài 2',
          sortOrder: 1,
          knowledge: [{
            nodeId: 'knowledge-1',
            name: 'Vectơ',
            requirement: 'Tính độ dài vectơ',
            requirementLevel: 'Recognize',
            sortOrder: 1,
          }],
        }],
      }],
    })),
  },
}))

function draft(overrides: Partial<AssignmentQuestionDraft> = {}): AssignmentQuestionDraft {
  return {
    questionId: 'q1',
    type: 'MULTIPLE_CHOICE',
    selectionMode: 'SINGLE',
    content: 'Câu hỏi',
    score: 1,
    orderIndex: 1,
    options: [],
    explanation: '',
    preservedMcqOptions: [],
    preservedMcqExplanation: '',
    preservedEssayExplanation: '',
    ...overrides,
  }
}

describe('question tag summary', () => {
  it('shows chapter, lesson, requirement and cognitive level, or null when missing', () => {
    const { rerender } = render(
      <QuestionTagSummary chapterName="Chương 1" lessonName="Bài 2" requirement="Tính độ dài vectơ" cognitiveLevel="Apply" />,
    )
    expect(screen.getByText('Chương').nextElementSibling).toHaveTextContent('Chương 1')
    expect(screen.getByText('Bài').nextElementSibling).toHaveTextContent('Bài 2')
    expect(screen.getByText('Yêu cầu cần đạt').nextElementSibling).toHaveTextContent('Tính độ dài vectơ')
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent('Vận dụng')

    // Vận dụng cao is a level of its own, stored as ApplyHigh.
    rerender(<QuestionTagSummary cognitiveLevel="ApplyHigh" />)
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent('Vận dụng cao')
    rerender(<QuestionTagSummary cognitiveLevel="Apply" requirementLevel="ApplyHigh" />)
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent(/^Vận dụng$/)

    rerender(<QuestionTagSummary />)
    expect(screen.getByText('Chương').nextElementSibling).toHaveTextContent('null')
    expect(screen.getByText('Bài').nextElementSibling).toHaveTextContent('null')
    expect(screen.getByText('Yêu cầu cần đạt').nextElementSibling).toHaveTextContent('null')
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent('null')
  })

  it('fills the requirement from the curriculum node of the question', async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cache}>
        <QuestionTagEditor
          question={draft({
            curriculumNodeId: 'knowledge-1',
            chapterName: 'Chương 1',
            lessonName: 'Bài 2',
            knowledgeName: 'Vectơ',
            cognitiveLevel: 'Recognize',
          })}
          subjectId="subject-1"
          gradeId="12"
          textbookSeriesId="series-1"
          onChange={() => undefined}
        />
      </QueryClientProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText('Yêu cầu cần đạt').nextElementSibling).toHaveTextContent('Tính độ dài vectơ')
    })
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent('Nhận biết')
    expect(screen.queryByText('Kiến thức')).toBeNull()
    expect(screen.queryByText('Mức độ')).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Yêu cầu cần đạt' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Độ khó' })).toBeInTheDocument()
  })

  it('uses the knowledge name when the requirement field is empty', async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { curriculumApi } = await import('@/features/curriculum/curriculum.api')
    vi.mocked(curriculumApi.getTree).mockResolvedValueOnce({
      textbookSeriesId: 'series-1',
      seriesName: 'Cánh diều',
      programLabel: null,
      chapters: [{
        nodeId: 'chapter-1',
        name: 'Chương III: Hệ thức lượng trong tam giác',
        sortOrder: 1,
        lessons: [{
          nodeId: 'lesson-1',
          name: 'Bài 6: Hệ thức lượng trong tam giác',
          sortOrder: 1,
          knowledge: [{
            nodeId: 'knowledge-1',
            name: 'Mô tả được cách giải tam giác và vận dụng được vào việc giải một số bài toán có nội dung thực tiễn.',
            requirement: null,
            requirementLevel: 'Apply',
            sortOrder: 1,
          }],
        }],
      }],
    })
    render(
      <QueryClientProvider client={cache}>
        <QuestionTagEditor
          question={draft({
            curriculumNodeId: 'knowledge-1',
            cognitiveLevel: 'Apply',
          })}
          subjectId="subject-1"
          gradeId="10"
          textbookSeriesId="series-1"
          onChange={() => undefined}
        />
      </QueryClientProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText('Yêu cầu cần đạt').nextElementSibling).toHaveTextContent('Mô tả được cách giải tam giác')
    })
  })

  it('shows the tagged requirement even when the question level differs', async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={cache}>
        <QuestionTagEditor
          question={draft({
            curriculumNodeId: 'knowledge-1',
            chapterName: 'Chương 1',
            lessonName: 'Bài 2',
            knowledgeName: 'Vectơ',
            cognitiveLevel: 'Apply',
          })}
          subjectId="subject-1"
          gradeId="12"
          textbookSeriesId="series-1"
          onChange={() => undefined}
        />
      </QueryClientProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText('Yêu cầu cần đạt').nextElementSibling).toHaveTextContent('Tính độ dài vectơ')
    })
    expect(screen.getByText('Độ khó').nextElementSibling).toHaveTextContent('Vận dụng')
  })
})
