import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RubricReviewWarnings } from '@/features/grading/components/rubric/RubricReviewWarnings'
import { normalizeRubricPayload } from '@/features/grading/utils/normalizeRubricPayload'

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

describe('Rubric review warnings', () => {
  it('normalizes camelCase and snake_case warnings and drops blanks', () => {
    expect(normalizeRubricPayload({ steps: [], reviewWarnings: ['Sai số học', ' '] }).reviewWarnings).toEqual(['Sai số học'])
    expect(normalizeRubricPayload({ steps: [], review_warnings: ['Lệch đáp án'] }).reviewWarnings).toEqual(['Lệch đáp án'])
    expect(normalizeRubricPayload({ steps: [] }).reviewWarnings).toEqual([])
  })

  it('renders nothing without warnings', () => {
    const { container }=render(<RubricReviewWarnings warnings={['  ']} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists each warning under a review notice', () => {
    render(<RubricReviewWarnings warnings={['Barem tự mâu thuẫn: 5 ≠ 6.', 'Sai số học trong độ dài vectơ']} />)
    expect(screen.getByText(/hãy xem lại trước khi chốt/)).toBeInTheDocument()
    expect(screen.getByText('Barem tự mâu thuẫn: 5 ≠ 6.')).toBeInTheDocument()
    expect(screen.getByText('Sai số học trong độ dài vectơ')).toBeInTheDocument()
  })
})
