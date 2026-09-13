import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { materialsApi } from '@/features/assignments/api/assignmentBank.api'
import { useMaterialsRepository } from '@/features/assignments/hooks/bank/useMaterialsRepository'
import { materialsQueryKeys } from '@/features/assignments/hooks/bank/materialQueryKeys'
import { MaterialRepositoryContainer } from '@/features/assignments/components/teacher/bank/MaterialRepositoryContainer'
import { CreateFolderModal } from '@/features/assignments/components/teacher/bank/CreateFolderModal'
import type { AssignmentFolderListing, MaterialFolder } from '@/features/assignments/types/assignmentBank.types'

vi.mock('@/features/assignments/api/assignmentBank.api', () => ({ materialsApi: {
  getFolders: vi.fn(), getBankMaterials: vi.fn(), createFolder: vi.fn(), renameFolder: vi.fn(), moveFolder: vi.fn(), moveMaterial: vi.fn(), deleteFolder: vi.fn(),
} }))
const folder = (id: string, parent: string | null = null): MaterialFolder => ({ folderId: id, parentFolderId: parent,
  name: id, concurrencyToken: `version-${id}`, assignmentCount: 0, subtreeAssignmentCount: 0, descendantFolderCount: 0 })
const a = folder('A')
const x = folder('X', 'A')

function setup(route = '/teacher/materials') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })
  const Wrapper = ({ children }: PropsWithChildren) => <MemoryRouter initialEntries={[route]}><QueryClientProvider client={client}>{children}</QueryClientProvider></MemoryRouter>
  return { client, Wrapper }
}

beforeEach(() => {
  Object.values(materialsApi).forEach(method => vi.mocked(method).mockReset())
  vi.mocked(materialsApi.getFolders).mockImplementation(async parent => parent === 'A'
    ? { items: [x], breadcrumbs: [a] } : { items: [a], breadcrumbs: [] })
  vi.mocked(materialsApi.getBankMaterials).mockResolvedValue({ items: [], totalCount: 0, page: 1, pageSize: 20 })
})

describe('repository navigation and cache', () => {
  it('connects the rename menu to the API with the current version', async () => {
    vi.mocked(materialsApi.renameFolder).mockResolvedValue({ ...a, name: 'Renamed', concurrencyToken: 'new-version' })
    const { Wrapper } = setup()
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    await screen.findByRole('heading', { name: 'A' })
    fireEvent.click(screen.getByRole('button', { name: 'Thao tác thư mục' }))
    fireEvent.click(await screen.findByText('Đổi tên'))
    fireEvent.change(await screen.findByLabelText(/Tên thư mục/), { target: { value: 'Renamed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu tên' }))
    await waitFor(() => expect(materialsApi.renameFolder).toHaveBeenCalledWith({ folderId: 'A', name: 'Renamed', expectedVersion: 'version-A' }, expect.anything()))
  })

  it('sends a search within the selected folder', async () => {
    const { Wrapper } = setup('/teacher/materials?folderId=A')
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm bài tập trong thư mục' }), { target: { value: 'Algebra' } })
    await waitFor(() => expect(materialsApi.getBankMaterials).toHaveBeenCalledWith('A', 'Algebra', 1, 20, expect.any(AbortSignal)))
  })

  it('allows dragging a child folder back to Root through the tree', async () => {
    vi.mocked(materialsApi.moveFolder).mockResolvedValue({ ...x, parentFolderId: null })
    const { Wrapper } = setup('/teacher/materials?folderId=A')
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    const source = (await screen.findByRole('heading', { name: 'X' })).closest('[draggable]')!
    const tree = screen.getByRole('navigation', { name: 'Cây thư mục' })
    const target = within(tree).getByRole('button', { name: 'Tất cả bài tập' }).closest('.material-drop-target')!
    const data = new Map<string, string>()
    const dataTransfer = { effectAllowed: '', dropEffect: '', setData: (key: string, value: string) => data.set(key, value), getData: (key: string) => data.get(key) ?? '' }
    fireEvent.dragStart(source, { dataTransfer })
    fireEvent.dragOver(target, { dataTransfer })
    fireEvent.drop(target, { dataTransfer })
    await waitFor(() => expect(materialsApi.moveFolder).toHaveBeenCalledWith({ folderId: 'X', parentFolderId: null, expectedVersion: 'version-X' }, expect.anything()))
  })
  it('reads current folder from breadcrumbs and restores the title after reload', async () => {
    const { Wrapper } = setup('/teacher/materials?folderId=A')
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    expect(await screen.findByRole('heading', { level: 1, name: 'A' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'X' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tạo thư mục' })).toBeEnabled()
  })
  it('changes the heading when opening a folder without relying on child items for its name', async () => {
    const { Wrapper } = setup()
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    fireEvent.click(await screen.findByRole('heading', { name: 'A' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'A' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'X' })).toBeInTheDocument()
  })
  it('inserts a created child into the listing object immediately, before a delayed refetch', async () => {
    const { Wrapper, client } = setup('/teacher/materials?folderId=A')
    const { result } = renderHook(() => useMaterialsRepository(), { wrapper: Wrapper })
    await waitFor(() => expect(result.current.currentFolder?.name).toBe('A'))
    const created = folder('New', 'A')
    vi.mocked(materialsApi.createFolder).mockResolvedValue(created)
    let release!: (value: AssignmentFolderListing) => void
    vi.mocked(materialsApi.getFolders).mockImplementation(() => new Promise(resolve => { release = resolve }))
    let pending!: Promise<boolean>
    act(() => { pending = result.current.createFolder('New') })
    await waitFor(() => expect(result.current.folders.some(f => f.folderId === 'New')).toBe(true))
    expect(materialsApi.createFolder).toHaveBeenCalledWith({ name: 'New', parentFolderId: 'A' }, expect.anything())
    expect(client.getQueryData<AssignmentFolderListing>(materialsQueryKeys.folders('A'))?.breadcrumbs).toEqual([a])
    await act(async () => { release({ items: [x, created], breadcrumbs: [a] }); await pending })
  })
  it('does not create fake folders when the create API fails', async () => {
    const { Wrapper } = setup()
    const { result } = renderHook(() => useMaterialsRepository(), { wrapper: Wrapper })
    await waitFor(() => expect(result.current.folders).toHaveLength(1))
    vi.mocked(materialsApi.createFolder).mockRejectedValue(new Error('Tên đã tồn tại'))
    await act(async () => { expect(await result.current.createFolder('A')).toBe(false) })
    expect(result.current.folders).toEqual([a])
    expect(result.current.error).toBe('Tên đã tồn tại')
  })
  it('uses the server version for a move and preserves data on conflict without retrying', async () => {
    const { Wrapper } = setup()
    const { result } = renderHook(() => useMaterialsRepository(), { wrapper: Wrapper })
    await waitFor(() => expect(result.current.folders).toHaveLength(1))
    vi.mocked(materialsApi.moveFolder).mockRejectedValue({ isAxiosError: true, response: { status: 409, data: { code: 'BANK_VERSION_CONFLICT' } } })
    await act(async () => {
      expect(await result.current.moveItem({ kind: 'folder', id: 'A', parentId: null, name: 'A', version: 'version-A' }, 'B')).toBe(false)
    })
    expect(materialsApi.moveFolder).toHaveBeenCalledExactlyOnceWith({ folderId: 'A', parentFolderId: 'B', expectedVersion: 'version-A' }, expect.anything())
    expect(result.current.folders).toEqual([a])
    expect(result.current.error).toContain('Dữ liệu đã thay đổi')
  })
  it('keeps the create dialog and name on failure and closes only after success', async () => {
    const submit = vi.fn().mockResolvedValue(false)
    const close = vi.fn()
    render(<CreateFolderModal open onSubmit={submit} onClose={close} />)
    fireEvent.change(screen.getByLabelText(/Tên thư mục/), { target: { value: 'New' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thư mục' }))
    await screen.findByText(/Chưa lưu được thư mục/)
    expect(close).not.toHaveBeenCalled()
    expect(screen.getByLabelText(/Tên thư mục/)).toHaveValue('New')
    submit.mockResolvedValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thư mục' }))
    await waitFor(() => expect(close).toHaveBeenCalledOnce())
  })
  it('shows a confirmation with both bank-only delete choices', async () => {
    const { Wrapper } = setup()
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    await screen.findByRole('heading', { name: 'A' })
    fireEvent.click(screen.getByRole('button', { name: 'Thao tác thư mục' }))
    fireEvent.click(await screen.findByText('Xóa thư mục'))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Chỉ xóa thư mục' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Gỡ tất cả khỏi Kho' })).toBeInTheDocument()
    expect(materialsApi.deleteFolder).not.toHaveBeenCalled()
  })
  it('wires the rendered file card drop to the backend move API', async () => {
    const file = { assignmentId: 'file-1', title: 'Algebra', folderId: null, status: 'Published', classId: 'class',
      sessionId: null, lessonId: null, createdAt: '2026-09-13T00:00:00Z', concurrencyToken: 'real-version' }
    vi.mocked(materialsApi.getBankMaterials).mockResolvedValue({ items: [file], totalCount: 1, page: 1, pageSize: 20 })
    vi.mocked(materialsApi.moveMaterial).mockResolvedValue({ ...file, folderId: 'A' })
    const { Wrapper } = setup()
    render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
    const source = (await screen.findByRole('heading', { name: 'Algebra' })).closest('[draggable]')!
    const target = screen.getByRole('heading', { name: 'A' }).closest('.material-drop-target')!
    const data = new Map<string, string>()
    const dataTransfer = { effectAllowed: '', dropEffect: '', setData: (key: string, value: string) => data.set(key, value), getData: (key: string) => data.get(key) ?? '' }
    fireEvent.dragStart(source, { dataTransfer })
    fireEvent.dragOver(target, { dataTransfer })
    fireEvent.drop(target, { dataTransfer })
    await waitFor(() => expect(materialsApi.moveMaterial).toHaveBeenCalledExactlyOnceWith({ assignmentId: 'file-1', folderId: 'A', expectedVersion: 'real-version' }, expect.anything()))
  })
})
