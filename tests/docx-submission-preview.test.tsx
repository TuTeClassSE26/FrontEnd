import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DocxSubmissionPreview } from '@/features/grading/components/docx-preview/DocxSubmissionPreview'

vi.mock('@/features/grading/hooks/useDocxPreview', () => ({
  useStructuredDocxPreview: () => ({
    data: {
      fileName: 'Answerdocx.docx',
      blocks: [
        { type: 'paragraph', inlines: [{ type: 'text', text: 'Bài làm DOCX hỗn hợp', bold: true }] },
        { type: 'table', rows: [{ cells: [{ text: 'STT' }, { text: 'Giá trị' }] }, { cells: [{ text: '1' }, { text: '42' }] }] },
        { type: 'equation', latex: 'x^2+1' },
        { type: 'image', image: { dataUrl: 'data:image/png;base64,AA==', contentType: 'image/png', sha256: '1234567890abcdef' } },
      ],
      stats: { paragraphs: 1, tables: 3, tableDataRows: 150, images: 3, equations: 5, processingMilliseconds: 12, sourceSha256: 'fixture' },
      warnings: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useLibreOfficeDocxPreview: () => ({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() }),
  useDocxPreviewSource: () => ({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() }),
}))

describe('DocxSubmissionPreview', () => {
  it('shows four comparison modes and structured DOCX content', () => {
    render(<div style={{ position: 'relative', height: 800 }}><DocxSubmissionPreview open fileName="Answerdocx.docx" onClose={vi.fn()} /></div>)

    expect(screen.getByRole('button', { name: /OpenXML/ })).toHaveClass('is-active')
    expect(screen.getByRole('button', { name: /LibreOffice HTML/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /docx-preview/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Mammoth HTML/ })).toBeInTheDocument()
    expect(screen.getByText('3 bảng · 150 dòng')).toBeInTheDocument()
    expect(screen.getByText('5 công thức')).toBeInTheDocument()
    expect(screen.getByText('Bài làm DOCX hỗn hợp')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '42' })).toBeInTheDocument()
    expect(document.querySelector('.docx-submission-preview__body')).toHaveClass('is-document')
    expect(document.querySelector('.docx-submission-preview__structured')?.textContent).not.toBe('')

    fireEvent.click(screen.getByRole('button', { name: /Mammoth HTML/ }))
    expect(screen.getByRole('button', { name: /Mammoth HTML/ })).toHaveClass('is-active')
  })
})
