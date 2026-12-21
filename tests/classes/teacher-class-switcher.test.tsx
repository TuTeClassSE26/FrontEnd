import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TeacherClassSelector } from '@/features/classes/components/overview/TeacherClassSelector'
import type { TeacherOwnedClass } from '@/features/classes/types/class.types'

function Providers({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
}

const classes: TeacherOwnedClass[] = [
  { classId: 'class-1', className: 'Lớp Toán 9', studentCount: 24, imageUrl: null, status: 'Active', tone: 'blue' },
  { classId: 'class-2', className: 'Lớp Văn 8', studentCount: 20, imageUrl: null, status: 'Completed', tone: 'rose' },
]

describe('teacher class switcher push drawer', () => {
  it('renders the shared push variant and selects another class', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    render(
      <Providers>
        <TeacherClassSelector
          heading="Tổng quan lớp"
          selectedClass={classes[0]}
          classes={classes}
          isOpen
          onOpen={vi.fn()}
          onClose={onClose}
          onSelect={onSelect}
        />
      </Providers>,
    )

    expect(document.querySelector('.class-switcher__drawer')).toHaveClass('class-switcher__drawer--push', 'is-open')
    expect(document.querySelector('.class-switcher__overlay')).toHaveClass('class-switcher__overlay--push')
    fireEvent.click(screen.getByText('Lớp Văn 8').closest('button')!)
    expect(onSelect).toHaveBeenCalledWith('class-2')
    fireEvent.click(document.querySelector<HTMLButtonElement>('.class-switcher__overlay')!)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('exposes the shared filter and closes with Escape', () => {
    const onClose = vi.fn()
    const cycleStatus = vi.fn()
    render(
      <Providers>
        <TeacherClassSelector
          heading="Học viên lớp"
          selectedClass={classes[0]}
          classes={classes}
          filter={{
            status: 'All',
            classes,
            isLoading: false,
            error: null,
            cycleStatus,
            retry: vi.fn(),
          }}
          isOpen
          onOpen={vi.fn()}
          onClose={onClose}
          onSelect={vi.fn()}
        />
      </Providers>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Lọc lớp: Tất cả lớp/ }))
    expect(cycleStatus).toHaveBeenCalledOnce()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
