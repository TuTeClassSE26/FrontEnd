import { act, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MaterialThumbnail } from '@/features/materials/components/MaterialThumbnail'
import { materialsApi } from '@/features/materials/materials.api'
import type { LearningMaterial } from '@/features/materials/materials.api'

vi.mock('@/features/materials/materials.api', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/materials/materials.api')>(),
  materialsApi: { fetchFile: vi.fn() },
}))

const fakePage = { getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }), render: vi.fn(() => ({ promise: Promise.resolve(), cancel: () => {} })) }
const fakePdf = { numPages: 4, getPage: vi.fn(async () => fakePage) }
const pdfCalls: unknown[][] = []
vi.mock('@/features/materials/hooks/usePdfFromBlob', () => ({
  PDF_CSS_SCALE: 4 / 3,
  usePdfFromBlob: (...args: unknown[]) => {
    pdfCalls.push(args)
    return args[0] ? { document: fakePdf, sizes: [{ width: 800, height: 1066 }], error: '' } : { document: null, sizes: [], error: '' }
  },
}))

// Cards start off screen; tests decide when they scroll into view.
let reveal: () => void = () => {}
class FakeIntersectionObserver {
  constructor(private readonly callback: IntersectionObserverCallback) { reveal = () => this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver) }
  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() { return [] }
}

const base: LearningMaterial = { materialId: 'm', title: 'x', fileName: 'x', kind: 'docs', fileSize: 2048, createdAt: '2026-09-29', link: null }
const icon = <span data-testid="icon">ICON</span>

function mount(material: LearningMaterial) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MaterialThumbnail material={material} fallback={icon} />
  </QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  pdfCalls.length = 0
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  URL.createObjectURL = vi.fn(() => 'blob:thumb')
  URL.revokeObjectURL = vi.fn()
  vi.mocked(materialsApi.fetchFile).mockResolvedValue(new Blob(['x']))
})

describe('library card preview', () => {
  it('waits until the card is visible, then shows the image itself', async () => {
    mount({ ...base, materialId: 'img', title: 'Sơ đồ.png', fileName: 'Sơ đồ.png', kind: 'media' })
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(materialsApi.fetchFile).not.toHaveBeenCalled()

    act(() => reveal())
    expect(await screen.findByAltText('Xem trước Sơ đồ.png')).toHaveAttribute('src', 'blob:thumb')
    expect(screen.getByText('PNG')).toHaveClass('material-thumb__badge')
  })

  it('draws only the first page of a PDF', async () => {
    mount({ ...base, materialId: 'pdf', title: 'Đề.pdf', fileName: 'Đề.pdf' })
    act(() => reveal())
    expect(await screen.findByLabelText('Xem trước trang 1 của Đề.pdf')).toBeInTheDocument()
    expect(pdfCalls.some(([blob, maxPages]) => blob && maxPages === 1)).toBe(true)
  })

  it('keeps the icon for Word files and for files too large to preview', () => {
    mount({ ...base, title: 'Giáo án.docx', fileName: 'Giáo án.docx' })
    mount({ ...base, materialId: 'big', title: 'Lớn.pdf', fileName: 'Lớn.pdf', fileSize: 11 * 1024 * 1024 })
    act(() => reveal())
    expect(screen.getAllByTestId('icon')).toHaveLength(2)
    expect(materialsApi.fetchFile).not.toHaveBeenCalled()
  })
})
