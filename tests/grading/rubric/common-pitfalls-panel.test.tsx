import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CommonPitfallsPanel } from '@/features/grading/components/rubric/CommonPitfallsPanel'
import { normalizeRubricPayload } from '@/features/grading/utils/normalizeRubricPayload'

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

describe('Rubric common pitfalls panel', () => {
  it('normalizes camelCase and snake_case pitfalls, drops blanks and ignores old grading notes', () => {
    const fromCamel=normalizeRubricPayload({ steps: [], commonPitfalls: ['Quên ĐKXĐ', '  '], gradingNotes: ['cũ'] })
    expect(fromCamel.commonPitfalls).toEqual(['Quên ĐKXĐ'])
    expect(fromCamel).not.toHaveProperty('gradingNotes')
    expect(normalizeRubricPayload({ steps: [], common_pitfalls: ['Sai dấu'] }).commonPitfalls).toEqual(['Sai dấu'])
    expect(normalizeRubricPayload({ steps: [] }).commonPitfalls).toEqual([])
  })

  it('renders nothing when there are no pitfalls', () => {
    const { container }=render(<CommonPitfallsPanel pitfalls={['  ']} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is collapsed by default, then lists pitfalls read-only', () => {
    render(<CommonPitfallsPanel pitfalls={['Quên đổi dấu']} />)
    expect(screen.queryByText('Quên đổi dấu')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('Lỗi hay gặp của học sinh (1)'))
    expect(screen.getByText('Quên đổi dấu')).toBeInTheDocument()
    expect(screen.getByText(/AI soi kỹ các lỗi này khi chấm/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})
