import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ClassGeneralSettings } from '@/features/classes/components/settings/ClassGeneralSettings'
import type { ClassSettings, ClassSettingsFlowController } from '@/features/classes/types/classSettings.types'

const mockSessions = [
  {
    sessionId: 'session-1',
    classId: 'class-1',
    className: 'Toán 9A',
    startDateTime: '2026-11-05T08:00:00Z',
    endDateTime: '2026-11-05T09:30:00Z',
    isOnline: false,
    status: 'Scheduled' as const,
  },
  {
    sessionId: 'session-2',
    classId: 'class-1',
    className: 'Toán 9A',
    startDateTime: '2026-11-12T08:00:00Z',
    endDateTime: '2026-11-12T09:30:00Z',
    isOnline: false,
    status: 'Scheduled' as const,
  },
]

const mockInvoices: any[] = []

vi.mock('@/features/schedules', () => ({
  useScheduleCalendar: () => ({
    data: { sessions: mockSessions },
    isLoading: false,
  }),
}))

vi.mock('@/features/tuition', () => ({
  useTuition: () => ({
    query: { data: mockInvoices, isLoading: false, isError: false },
  }),
}))

function Harness() {
  const [settings, setSettings] = useState<ClassSettings>({
    requireStudentApproval: false,
    allowStudentLeave: true,
    allowFeedActivity: true,
    sessionDurationMinutes: 90,
    tuitionCycleSessions: 8,
    tuitionCycleMonths: 1,
    tuitionStartDate: null,
    tuitionEndDate: null,
  })

  const flow = {
    classId: 'class-1',
    activeTab: 'settings',
    setActiveTab: vi.fn(),
    invitationFlow: {} as any,
    isLoading: false,
    isError: false,
    errorMessage: null,
    data: undefined,
    gradeLevelOptions: [],
    className: 'Toán 9A',
    setClassName: vi.fn(),
    imageUrl: null,
    previewUrl: null,
    gradeLevel: 'Grade9' as const,
    setGradeLevel: vi.fn(),
    description: '',
    setDescription: vi.fn(),
    feeType: 'Monthly' as const,
    setFeeType: vi.fn(),
    feeAmount: 50000,
    setFeeAmount: vi.fn(),
    status: 'Active' as const,
    setStatus: vi.fn(),
    settings,
    setSettings,
    handleSessionDurationChange: vi.fn(),
    handleImageSelect: vi.fn(),
    handleRemoveImage: vi.fn(),
    isUploadingImage: false,
    handleSubmit: vi.fn(),
    handleReset: vi.fn(),
    isSubmitting: false,
    isCheckingTuition: false,
    fieldErrors: {},
    isDeleteModalOpen: false,
    setIsDeleteModalOpen: vi.fn(),
    handleDeleteClass: vi.fn(),
    isDeleting: false,
  } as unknown as ClassSettingsFlowController

  return <ClassGeneralSettings flow={flow} subjectName="Toán học" />
}

describe('ClassGeneralSettings tuition start date', () => {
  it('defaults tuition start date to the first session date for Monthly feeType', async () => {
    const client = new QueryClient()
    render(
      <QueryClientProvider client={client}>
        <Harness />
      </QueryClientProvider>
    )

    await waitFor(() => {
      const startDateInput = screen.getByPlaceholderText('Chọn ngày bắt đầu kỳ') as HTMLInputElement
      expect(startDateInput.value).toBe('05/11/2026')
    })

    expect(screen.queryByText(/Mặc định từ buổi học đầu tiên:/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Lấy ngày buổi đầu/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Học phí tháng = số buổi hoàn thành/)).not.toBeInTheDocument()
  })

  it('calculates preset end date based on first session start date', async () => {
    const client = new QueryClient()
    render(
      <QueryClientProvider client={client}>
        <Harness />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('3 tháng')).toBeInTheDocument()
    })

    const preset3MonthsBtn = screen.getByRole('button', { name: '3 tháng' })
    preset3MonthsBtn.click()

    await waitFor(() => {
      const endDateInput = screen.getByPlaceholderText('Chọn ngày kết thúc kỳ')
      expect((endDateInput as HTMLInputElement).value).toBe('31/01/2027')
    })
  })
})

