import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppErrorBoundary } from '@/shared/components/AppErrorBoundary'

function BrokenScreen() {
  throw new Error('Render failure used by the boundary test')
}

function TestNavigation() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => navigate('/safe')}>Đi tới trang an toàn</button>
}

describe('AppErrorBoundary', () => {
  it('shows a recoverable fallback instead of a blank root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <MemoryRouter initialEntries={['/broken']}>
        <AppErrorBoundary>
          <Routes><Route path="/broken" element={<BrokenScreen />} /></Routes>
        </AppErrorBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Trang này đang gặp sự cố')
    expect(screen.getByRole('button', { name: /Tải lại trang/ })).toBeInTheDocument()
  })

  it('resets the failure after the URL changes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <MemoryRouter initialEntries={['/broken']}>
        <TestNavigation />
        <AppErrorBoundary>
          <Routes>
            <Route path="/broken" element={<BrokenScreen />} />
            <Route path="/safe" element={<div>Trang đã phục hồi</div>} />
          </Routes>
        </AppErrorBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đi tới trang an toàn' }))
    await waitFor(() => expect(screen.getByText('Trang đã phục hồi')).toBeInTheDocument())
  })
})
