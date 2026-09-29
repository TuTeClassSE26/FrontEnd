import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MaterialBrowser } from '@/features/materials/MaterialBrowser'
import { materialsApi, validateMaterialFile } from '@/features/materials/materials.api'
import type { LearningMaterial } from '@/features/materials/materials.api'

vi.mock('@/features/materials/materials.api', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/materials/materials.api')>(),
  materialsApi: { list: vi.fn(), session: vi.fn(), upload: vi.fn(), link: vi.fn(), attach: vi.fn(), detach: vi.fn(), remove: vi.fn(), rename: vi.fn(), download: vi.fn() },
}))
const doc: LearningMaterial = { materialId: 'pdf', title: 'Bài học.pdf', fileName: 'Bài học.pdf', kind: 'docs', fileSize: 15, createdAt: '2026-09-29', link: null }
const photo: LearningMaterial = { ...doc, materialId: 'photo', title: 'Hình.png', fileName: 'Hình.png', kind: 'media' }
function setup(canManage = true) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    <MaterialBrowser sessionId="session-1" canManage={canManage} />
  </QueryClientProvider>)
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(materialsApi.session).mockResolvedValue([doc, photo])
  vi.mocked(materialsApi.list).mockResolvedValue({ items: [photo], totalCount: 1 })
})
describe('Lesson materials', () => {
  it('lets students save files but hides upload, removal and private library controls', async () => {
    setup(false)
    await screen.findByText(photo.title)
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    await waitFor(() => expect(materialsApi.download).toHaveBeenCalledWith(photo))
    expect(screen.queryByRole('button', { name: /Xóa/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Chọn từ kho')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Chọn file tài liệu')).not.toBeInTheDocument()
  })
  it('filters displayed files and the file chooser by the selected group', async () => {
    setup()
    await screen.findByText(photo.title)
    expect(screen.queryByText(doc.title)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Chọn file tài liệu')).toHaveAttribute('accept', '.jpg,.jpeg,.png,.webp,.mp4,.webm')
    fireEvent.click(screen.getByRole('button', { name: 'Tài liệu', exact: true }))
    await screen.findByText(doc.title)
    expect(screen.queryByText(photo.title)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Chọn file tài liệu')).toHaveAttribute('accept', '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx')
    fireEvent.click(screen.getByRole('button', { name: 'Link', exact: true }))
    expect(screen.queryByLabelText('Chọn file tài liệu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm link' })).toBeInTheDocument()
  })
  it('rejects a PDF in media without sending an upload', async () => {
    setup()
    fireEvent.change(screen.getByLabelText('Chọn file tài liệu'), { target: { files: [new File(['%PDF'], 'wrong.pdf')] } })
    await screen.findByText(/File không đúng nhóm/)
    expect(materialsApi.upload).not.toHaveBeenCalled()
  })
  it('uploads a PDF to the selected session and refreshes the list', async () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Tài liệu', exact: true }))
    const file = new File(['%PDF-1.7'], 'new.pdf')
    vi.mocked(materialsApi.upload).mockResolvedValue(doc)
    fireEvent.change(screen.getByLabelText('Chọn file tài liệu'), { target: { files: [file] } })
    await waitFor(() => expect(materialsApi.upload).toHaveBeenCalledWith(file, 'docs', 'session-1', expect.any(Function), undefined))
  })
  it('detaches from a session without deleting the library file', async () => {
    setup()
    await screen.findByText(photo.title)
    fireEvent.click(screen.getByRole('button', { name: 'Xóa ' + photo.title }))
    await screen.findByText('File vẫn được giữ trong kho Tài liệu.')
    fireEvent.click(screen.getByRole('button', { name: 'Gỡ', exact: true }))
    await waitFor(() => expect(materialsApi.detach).toHaveBeenCalledWith('session-1', 'photo'))
    expect(materialsApi.remove).not.toHaveBeenCalled()
  })
  it('validates empty and oversized files before upload', () => {
    expect(validateMaterialFile(new File([], 'file.pdf'), 'docs')).toContain('File rỗng')
    const oversized = new File(['x'], 'big.mp4')
    Object.defineProperty(oversized, 'size', { value: 101 * 1024 * 1024 })
    expect(validateMaterialFile(oversized, 'media')).toContain('quá dung lượng')
  })
})

