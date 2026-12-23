import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import { WorkspaceDock } from '@/shared/layouts/WorkspaceDock/WorkspaceDock'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'

describe('shared student workspace UI', () => {
  it('selects a class and exposes the final action', () => {
    const onSelect = vi.fn()
    const onJoin = vi.fn()
    render(
      <MemoryRouter>
        <ClassSwitcher
          heading="Tổng quan lớp"
          selectedName="Lớp A"
          selectedId="a"
          items={[{ id: 'a', name: 'Lớp A', tone: 'blue', status: 'active', statusLabel: 'Đang học' }]}
          isOpen
          action={{ label: 'Tham gia lớp', onClick: onJoin }}
          onOpen={vi.fn()}
          onClose={vi.fn()}
          onSelect={onSelect}
        />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getAllByText('Lớp A')[1].closest('button')!)
    fireEvent.click(screen.getByRole('button', { name: 'Tham gia lớp' }))
    expect(onSelect).toHaveBeenCalledWith('a')
    expect(onJoin).toHaveBeenCalledOnce()
  })

  it('renders routes and disables unfinished dock items', () => {
    render(
      <MemoryRouter initialEntries={['/student/classes']}>
        <WorkspaceDock
          ariaLabel="Điều hướng học sinh"
          storageKey="student-test-dock"
          compact
          items={[
            { label: 'Tổng quan', icon: <WorkspaceIcon name="grid" />, tone: 'blue', to: '/student/classes' },
            { label: 'Lịch học', icon: <WorkspaceIcon name="calendar" />, tone: 'green' },
          ]}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Tổng quan' })).toHaveClass('is-active')
    expect(screen.getByRole('button', { name: 'Lịch học' })).toBeDisabled()
    expect(screen.getByRole('navigation', { name: 'Điều hướng học sinh' }).parentElement?.parentElement).toHaveClass('is-compact')
  })

  it('only lets actual dock controls capture pointer events', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/shared/layouts/WorkspaceDock/workspace-dock.css'), 'utf8')
    expect(css).toMatch(/\.workspace-dock-shell,\s*\.workspace-dock\s*{\s*pointer-events:\s*none;/)
    expect(css).toMatch(/\.workspace-dock__nav,\s*\.workspace-dock__toggle\s*{\s*pointer-events:\s*auto;/)
  })
})
