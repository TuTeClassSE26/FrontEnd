import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MaterialBrowser } from '@/features/materials/MaterialBrowser'
import { MaterialViewer } from '@/features/materials/components/viewer/MaterialViewer'
import { materialsApi, previewKind } from '@/features/materials/materials.api'
import type { LearningMaterial } from '@/features/materials/materials.api'

vi.mock('@/features/materials/materials.api', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/materials/materials.api')>(),
  materialsApi: { session: vi.fn(), download: vi.fn(), fetchFile: vi.fn() },
}))

// pdf.js needs a real canvas; a three-page fake document is enough to drive the viewer.
const fakePage = { getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }), render: () => ({ promise: Promise.resolve(), cancel: () => {} }) }
const fakePdf = { numPages: 3, getPage: vi.fn(async () => fakePage) }
vi.mock('@/features/materials/hooks/usePdfFromBlob', () => ({
  PDF_CSS_SCALE: 4 / 3,
  usePdfFromBlob: (blob?: Blob) => blob
    ? { document: fakePdf, sizes: [1, 2, 3].map(() => ({ width: 800, height: 1066 })), error: '' }
    : { document: null, sizes: [], error: '' },
}))

const base: LearningMaterial = { materialId: 'm', title: 'x', fileName: 'x', kind: 'docs', fileSize: 2048, createdAt: '2026-09-29', link: null }
const pdf: LearningMaterial = { ...base, materialId: 'pdf', title: 'Đề cương.pdf', fileName: 'Đề cương.pdf' }
const word: LearningMaterial = { ...base, materialId: 'word', title: 'Bài giảng.docx', fileName: 'Bài giảng.docx' }
const photo: LearningMaterial = { ...base, materialId: 'photo', title: 'Hình.PNG', fileName: 'Hình.PNG', kind: 'media' }

function wrap(node: React.ReactNode) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{node}</QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
  vi.mocked(materialsApi.fetchFile).mockResolvedValue(new Blob(['x'], { type: 'application/pdf' }))
})

describe('material viewer', () => {
  it('views images, videos and PDFs in the app and leaves office files to download', () => {
    expect(previewKind(photo)).toBe('image')
    expect(previewKind({ ...photo, fileName: 'clip.webm' })).toBe('video')
    expect(previewKind(pdf)).toBe('pdf')
    expect(previewKind(word)).toBeNull()
    expect(previewKind({ ...base, fileName: 'bang.xlsx' })).toBeNull()
    expect(previewKind({ ...base, kind: 'links', fileName: null })).toBeNull()
  })

  it('opens a PDF full screen with its real name, page count, page jump and zoom', async () => {
    const onClose = vi.fn()
    wrap(<MaterialViewer material={pdf} onClose={onClose} />)
    const viewer = await screen.findByRole('dialog', { name: 'Xem ' + pdf.title })
    expect(within(viewer).getByRole('heading', { name: pdf.title })).toBeInTheDocument()
    expect(await within(viewer).findByText('/ 3')).toBeInTheDocument()
    expect(within(viewer).getAllByRole('button', { name: /Đến trang/ })).toHaveLength(3)

    const pageInput = within(viewer).getByLabelText('Trang hiện tại')
    fireEvent.change(pageInput, { target: { value: '2' } })
    fireEvent.keyDown(pageInput, { key: 'Enter' })
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(pageInput).toHaveValue('2')

    const zoom = within(viewer).getByRole('button', { name: /Mức thu phóng/ })
    const before = zoom.textContent
    fireEvent.click(within(viewer).getByRole('button', { name: 'Phóng to' }))
    expect(zoom.textContent).not.toBe(before)

    fireEvent.click(within(viewer).getByRole('button', { name: 'Tải về' }))
    await waitFor(() => expect(materialsApi.download).toHaveBeenCalledWith(pdf, expect.any(Blob)))

    fireEvent.keyDown(viewer, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('opens a session image in the viewer by clicking it, while Word only offers a download', async () => {
    vi.mocked(materialsApi.session).mockResolvedValue([photo, word])
    vi.mocked(materialsApi.fetchFile).mockResolvedValue(new Blob(['x'], { type: 'image/png' }))
    wrap(<MaterialBrowser sessionId="session-1" canManage={false} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Xem ' + photo.title }))
    const viewer = await screen.findByRole('dialog', { name: 'Xem ' + photo.title })
    expect(await within(viewer).findByAltText(photo.title)).toHaveAttribute('src', 'blob:preview')
    expect(within(viewer).queryByLabelText('Trang hiện tại')).not.toBeInTheDocument()
    expect(materialsApi.download).not.toHaveBeenCalled()

    expect(screen.queryByRole('button', { name: 'Xem ' + word.title })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tải về ' + word.title })).toBeInTheDocument()
  })
})
