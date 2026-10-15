import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useRepositoryDragDrop } from '@/features/assignments/hooks/bank/useRepositoryDragDrop'
import type { BankDragItem } from '@/features/assignments/types/assignmentBank.types'

function transfer() {
  const data = new Map<string, string>()
  return { effectAllowed: '', dropEffect: '', setData: (key: string, value: string) => data.set(key, value), getData: (key: string) => data.get(key) ?? '' }
}
function Harness({ item, move, target, disabled = false }: {
  item: BankDragItem; move: (item: BankDragItem, target: string | null) => Promise<boolean>; target: string | null; disabled?: boolean
}) {
  const drag = useRepositoryDragDrop(move, disabled)
  return <><div data-testid="source" {...drag.sourceProps(item)}>Source</div><div data-testid="target" {...drag.targetProps(target)}>Target</div></>
}
const assignment: BankDragItem = { kind: 'assignment', id: 'file', name: 'File', parentId: null, version: 'server-version' }

describe('bank drag/drop', () => {
  it.each([
    [assignment, 'A'],
    [{ ...assignment, parentId: 'A' }, 'B'],
    [{ ...assignment, parentId: 'A' }, null],
    [{ ...assignment, kind: 'folder', id: 'X' }, 'A'],
  ] as [BankDragItem, string | null][])('moves an internal item to its selected destination', async (item, target) => {
    const move = vi.fn().mockResolvedValue(true)
    render(<Harness item={item} move={move} target={target} />)
    const dataTransfer = transfer()
    fireEvent.dragStart(screen.getByTestId('source'), { dataTransfer })
    fireEvent.dragOver(screen.getByTestId('target'), { dataTransfer })
    expect(dataTransfer.dropEffect).toBe('move')
    fireEvent.drop(screen.getByTestId('target'), { dataTransfer })
    await waitFor(() => expect(move).toHaveBeenCalledExactlyOnceWith(item, target))
    fireEvent.drop(screen.getByTestId('target'), { dataTransfer })
    expect(move).toHaveBeenCalledTimes(1)
  })
  it.each([
    [assignment, null],
    [{ ...assignment, kind: 'folder', id: 'A' }, 'A'],
  ] as [BankDragItem, string | null][])('does not send a no-op or self-folder move', (item, target) => {
    const move = vi.fn()
    render(<Harness item={item} move={move} target={target} />)
    const dataTransfer = transfer()
    fireEvent.dragStart(screen.getByTestId('source'), { dataTransfer })
    fireEvent.drop(screen.getByTestId('target'), { dataTransfer })
    expect(move).not.toHaveBeenCalled()
  })
  it('ignores external files and cannot create fake assignments through a drop', () => {
    const move = vi.fn()
    render(<Harness item={assignment} move={move} target="A" />)
    fireEvent.drop(screen.getByTestId('target'), { dataTransfer: transfer() })
    expect(move).not.toHaveBeenCalled()
  })
  it('disables dragging during a pending write', () => {
    const move = vi.fn()
    render(<Harness item={assignment} move={move} target="A" disabled />)
    expect(screen.getByTestId('source')).toHaveAttribute('draggable', 'false')
    const dataTransfer = transfer()
    fireEvent.dragStart(screen.getByTestId('source'), { dataTransfer })
    fireEvent.drop(screen.getByTestId('target'), { dataTransfer })
    expect(move).not.toHaveBeenCalled()
  })
})
