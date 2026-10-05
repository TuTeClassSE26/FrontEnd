import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MaterialBrowser } from '@/features/materials/MaterialBrowser'
import { materialsApi, validateMaterialFile } from '@/features/materials/materials.api'
import type { LearningMaterial } from '@/features/materials/materials.api'

vi.mock('@/features/materials/materials.api', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/materials/materials.api')>(),
  materialsApi: { library: vi.fn(), list: vi.fn(), session: vi.fn(), upload: vi.fn(), link: vi.fn(), attach: vi.fn(), detach: vi.fn(), remove: vi.fn(), rename: vi.fn(), download: vi.fn() },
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
  vi.mocked(window.matchMedia).mockImplementation(query => ({ matches: false, media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }))
  vi.mocked(materialsApi.session).mockResolvedValue([doc, photo])
  vi.mocked(materialsApi.list).mockResolvedValue({ items: [photo], totalCount: 1 })
})
describe('Lesson materials', () => {
  it('browses folders inside the existing picker and filters files before attaching', async () => {
    const folders = [{ folderId: 'parent', parentFolderId: null, name: 'PostgreSQL' }, { folderId: 'child', parentFolderId: 'parent', name: '18' }]
    const nestedPhoto = { ...photo, materialId: 'nested-photo', title: 'Trong thư mục.png', folderId: 'child' }
    vi.mocked(materialsApi.library).mockImplementation(async (folderId, kind) => ({ folders,
      files: { items: folderId === 'child' ? (kind === 'media' ? [nestedPhoto] : [doc]) : [], totalCount: folderId === 'child' ? 1 : 0 } }))
    setup()
    fireEvent.click(await screen.findByRole('button', { name: 'Chọn từ kho' }))
    await screen.findByText('PostgreSQL')
    const parent = screen.getByText('PostgreSQL').closest('.ant-tree-treenode')!
    fireEvent.click(parent.querySelector('.ant-tree-switcher')!)
    fireEvent.click(await screen.findByText('18', { selector: '.ant-tree-title' }))
    await screen.findByText(nestedPhoto.title)
    expect(materialsApi.library).toHaveBeenLastCalledWith('child', 'media', '', 1)
    expect(screen.queryByText(doc.title)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Chọn', exact: true }))
    await waitFor(() => expect(materialsApi.attach).toHaveBeenCalledWith('session-1', 'nested-photo'))
  })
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

