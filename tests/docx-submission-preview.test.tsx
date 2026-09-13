import { render, screen } from '@testing-library/react'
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
}))

describe('DocxSubmissionPreview', () => {
  it('shows structured OpenXML DOCX content', () => {
    render(<div style={{ position: 'relative', height: 800 }}><DocxSubmissionPreview open fileName="Answerdocx.docx" onClose={vi.fn()} /></div>)

    expect(screen.getByRole('heading', { name: 'Answerdocx.docx' })).toBeInTheDocument()
    expect(screen.getByText(/OpenXML/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /LibreOffice HTML/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /docx-preview/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Mammoth HTML/ })).not.toBeInTheDocument()
    expect(screen.getByText('3 bảng · 150 dòng')).toBeInTheDocument()
    expect(screen.getByText('5 công thức')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Di chuyển/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Đường thẳng/ })).toBeInTheDocument()
    expect(screen.getByText('Bài làm DOCX hỗn hợp')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '42' })).toBeInTheDocument()
    expect(document.querySelector('.docx-submission-preview__structured')?.textContent).not.toBe('')
    expect(document.querySelector('.docx-submission-preview__stage')).toBeInTheDocument()
  })
})
