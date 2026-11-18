import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DocxSubmissionPreview } from '@/features/grading/components/docx-preview/DocxSubmissionPreview'
import { DOCX_INNER_HEIGHT, DOCX_PACK_SAFETY, DOCX_PAGE, estimateBlockHeight, paginateDocxBlocks, tableSliceHeight } from '@/features/grading/utils/paginateDocxBlocks'

vi.mock('@/features/grading/hooks/useDocxPreview', () => ({
  useStructuredDocxPreview: () => ({
    data: {
      fileName: 'Answerdocx.docx',
      blocks: [
        { type: 'paragraph', inlines: [{ type: 'text', text: 'Bài làm DOCX hỗn hợp', bold: true }] },
        { type: 'table', rows: [{ cells: [{ text: 'STT' }, { text: 'Giá trị' }] }, { cells: [{ text: '1' }, { text: '42' }] }] },
        { type: 'equation', latex: 'x^2+1' },
        { type: 'page_break' },
        { type: 'paragraph', inlines: [{ type: 'text', text: 'Nội dung trang hai' }] },
        { type: 'image', image: { dataUrl: 'data:image/png;base64,AA==', contentType: 'image/png', sha256: '1234567890abcdef' } },
      ],
      stats: { paragraphs: 2, tables: 1, tableDataRows: 1, images: 1, equations: 1, processingMilliseconds: 12, sourceSha256: 'fixture' },
      warnings: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}))

vi.mock('@/features/grading/hooks/useKeyedAnnotations', () => ({
  DOCX_BLOCKS_LAYER: 'blocks',
  imageLayerKey: (sha: string) => `img:${sha}`,
  useKeyedAnnotations: () => ({
    layers: {},
    edit: vi.fn(),
    undo: vi.fn(),
    redo: vi.fn(),
    discard: vi.fn(),
    clearAll: vi.fn(),
    save: vi.fn(async () => true),
    canUndo: false,
    canRedo: false,
    hasChanges: false,
    hasAny: true,
  }),
}))

describe('paginateDocxBlocks', () => {
  it('starts a new page on page_break and keeps original block indexes', () => {
    const pages = paginateDocxBlocks([
      { type: 'paragraph', inlines: [{ type: 'text', text: 'A' }] },
      { type: 'page_break' },
      { type: 'paragraph', inlines: [{ type: 'text', text: 'B' }] },
    ])
    expect(pages).toEqual([[{ blockIndex: 0 }], [{ blockIndex: 2 }]])
  })

  it('splits a long table across A4 pages and continues after the header row', () => {
    const rows = Array.from({ length: 50 }, (_, index) => ({
      cells: [{ text: index === 0 ? 'STT' : String(index) }],
    }))
    const pages = paginateDocxBlocks([
      { type: 'paragraph', inlines: [{ type: 'text', text: 'Intro' }] },
      { type: 'table', rows },
    ])
    const tableSlices = pages.flatMap(page => page.filter(item => item.blockIndex === 1))
    expect(DOCX_INNER_HEIGHT).toBe(DOCX_PAGE.height - DOCX_PAGE.padding - DOCX_PAGE.footer)
    expect(pages.length).toBeGreaterThan(1)
    expect(tableSlices.length).toBeGreaterThan(1)
    expect(tableSlices[0].rowStart).toBe(0)
    expect(tableSlices[1].rowStart).toBeGreaterThan(0)
    expect(tableSlices.at(-1)?.rowEnd).toBe(50)
    for (let index = 1; index < tableSlices.length; index += 1) {
      expect(tableSlices[index].rowStart).toBe(tableSlices[index - 1].rowEnd)
    }
    const continuation = tableSlices[1]
    expect((continuation.rowEnd ?? 0) - (continuation.rowStart ?? 0)).toBeGreaterThanOrEqual(24)
    for (const slice of tableSlices) {
      const start = slice.rowStart ?? 0
      const end = slice.rowEnd ?? start
      expect(tableSliceHeight(rows, start, end, start > 0)).toBeLessThanOrEqual(DOCX_INNER_HEIGHT)
    }
    expect(pages[0].some(item => item.blockIndex === 0)).toBe(true)
    expect(pages[0].some(item => item.blockIndex === 1)).toBe(true)
  })

  it('packs more one-line paragraphs onto an A4 page than a 52px estimate', () => {
    const blocks = Array.from({ length: 30 }, (_, index) => ({
      type: 'paragraph' as const,
      inlines: [{ type: 'text' as const, text: `Dòng ${index + 1}` }],
    }))
    const pages = paginateDocxBlocks(blocks)
    expect(pages[0].length).toBeGreaterThanOrEqual(22)
    for (const page of pages) {
      const height = page.reduce((sum, item) => sum + estimateBlockHeight(blocks[item.blockIndex]), 0)
      expect(height).toBeLessThanOrEqual(DOCX_INNER_HEIGHT - DOCX_PACK_SAFETY)
    }
    const short = estimateBlockHeight({ type: 'paragraph', inlines: [{ type: 'text', text: 'Ngắn' }] })
    const long = estimateBlockHeight({ type: 'paragraph', inlines: [{ type: 'text', text: 'x'.repeat(200) }] })
    expect(long).toBeGreaterThan(short)
  })
})

describe('DocxSubmissionPreview', () => {
  it('keeps A4 sheets, facing grid, table continuation, and matching rail thumbs', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <div style={{ position: 'relative', height: 800 }}><DocxSubmissionPreview open fileName="Answerdocx.docx" onClose={vi.fn()} /></div>
      </QueryClientProvider>,
    )

    expect(screen.getByLabelText('Answerdocx.docx')).toBeInTheDocument()
    const stage = document.querySelector('.docx-submission-preview__spread') as HTMLElement
    expect(stage).toBeTruthy()
    const sheets = stage.querySelectorAll('.docx-submission-preview__page')
    expect(sheets.length).toBe(2)
    expect(stage).not.toHaveClass('is-facing')
    expect(stage.textContent).toContain('Bài làm DOCX hỗn hợp')
    expect(stage.textContent).toContain('Nội dung trang hai')
    expect(stage.querySelector('.docx-submission-preview__table-scroll')).toBeTruthy()
    expect(DOCX_PAGE).toEqual(expect.objectContaining({ width: 1120, height: 1123, padding: 36, footer: 64 }))

    const rail = document.querySelector('.docx-submission-preview__workspace aside') as HTMLElement
    expect(rail).toBeTruthy()
    expect(rail.textContent).toContain('Trang 1')
    expect(rail.textContent).toContain('Trang 2')
    expect(rail.textContent).toContain('Bài làm DOCX hỗn hợp')
    expect(rail.textContent).toContain('Nội dung trang hai')
    expect(rail.querySelector('.docx-submission-preview__thumb .docx-submission-preview__page')).toBeTruthy()
    expect(rail.querySelector('img')).toBeTruthy()
    expect(stage.querySelector('img')).toBeTruthy()

    expect(screen.getByRole('button', { name: '1 trang' })).toHaveClass('is-active')
    fireEvent.click(screen.getByRole('button', { name: '2 trang' }))
    expect(screen.getByRole('button', { name: '2 trang' })).toHaveClass('is-active')
    expect(stage).toHaveClass('is-facing')
    expect(stage.querySelectorAll('.docx-submission-preview__page')).toHaveLength(2)

    fireEvent.click(rail.querySelectorAll('button')[1])
    expect(rail.querySelectorAll('button')[1]).toHaveClass('is-active')

    const footer = document.querySelector('.submission-annotation__footer') as HTMLElement
    expect(footer.textContent).toContain('Điểm câu tự luận')
    expect(footer.querySelector('.submission-annotation__pager')?.textContent).toMatch(/Trang 1/)

    fireEvent.click(screen.getByRole('button', { name: 'Xóa ghi chú tài liệu' }))
    expect(screen.getByText('Xóa toàn bộ ghi chú trên tài liệu này?')).toBeInTheDocument()
    const confirmWrap = [...document.querySelectorAll('.ant-modal-wrap')].find(node => node.textContent?.includes('Xóa toàn bộ ghi chú trên tài liệu này?')) as HTMLElement
    expect(Number.parseInt(confirmWrap.style.zIndex || '0', 10)).toBeGreaterThanOrEqual(2200)
  })
})
