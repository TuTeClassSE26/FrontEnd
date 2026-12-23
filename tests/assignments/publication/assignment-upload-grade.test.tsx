import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AssignmentUploadForm, type AssignmentUploadFormProps } from '@/features/assignments/components/teacher/upload/AssignmentUploadForm'

const baseProps: AssignmentUploadFormProps = {
  classes: [{ classId: 'class-1', className: 'Toán 9A', studentCount: 20, imageUrl: null, status: 'Active', tone: 'blue' }],
  selectedClassId: 'class-1',
  classDetail: {
    classId: 'class-1',
    className: 'Toán 9A',
    imageUrl: null,
    subject: { subjectId: 'subject-1', subjectName: 'Toán' },
    gradeLevel: 'Grade9',
    description: null,
    feeType: 'Free',
    feeAmount: 0,
    status: 'Active',
    settings: {
      requireStudentApproval: true,
      allowStudentLeave: false,
      allowFeedActivity: true,
      sessionDurationMinutes: 90,
    },
  },
  gradeLevelLabel: 'Lớp 9',
  sessions: [],
  initialSessionId: null,
  sessionErrorMessage: null,
  maxSizeMb: 50,
  isLoadingClasses: false,
  isLoadingClassDetail: false,
  isLoadingGradeLevels: false,
  isLoadingSessions: false,
  isSubmitting: false,
  errorMessage: null,
  gradeLevelError: null,
  onClassChange: vi.fn(),
  onSeriesChange: vi.fn(),
  series: [],
  selectedSeriesId: null,
  isLoadingSeries: false,
  onSubmit: vi.fn(),
  onBack: vi.fn(),
}

describe('assignment upload grade presentation', () => {
  it('shows the class-settings display label instead of the backend grade value', () => {
    const { rerender } = render(<AssignmentUploadForm {...baseProps} />)
    expect(screen.getByLabelText('Khối')).toHaveValue('Lớp 9')
    expect(screen.queryByDisplayValue('Grade9')).not.toBeInTheDocument()

    rerender(<AssignmentUploadForm {...baseProps} gradeLevelLabel="Lớp 12" />)
    expect(screen.getByLabelText('Khối')).toHaveValue('Lớp 12')
  })

  it('does not expose the technical value when the grade label cannot be loaded', () => {
    const { rerender } = render(<AssignmentUploadForm
      {...baseProps}
      gradeLevelLabel=""
      isLoadingGradeLevels
    />)
    expect(screen.getByLabelText('Khối')).toHaveAttribute('placeholder', 'Đang tải...')

    rerender(<AssignmentUploadForm
      {...baseProps}
      gradeLevelLabel=""
      gradeLevelError="Không thể tải tên khối lớp."
    />)
    expect(screen.getByLabelText(/Khối/)).toHaveAttribute('placeholder', 'Không xác định khối lớp')
    expect(screen.getByText('Không thể tải tên khối lớp.')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('Grade9')).not.toBeInTheDocument()
  })

  it('preselects the requested future session and clears it when the class changes', async () => {
    const session = {
      sessionId: 'session-1',
      classId: 'class-1',
      className: 'Toán 9A',
      subjectName: 'Toán',
      startDateTime: '2099-08-31T08:00:00Z',
      endDateTime: '2099-08-31T09:30:00Z',
      isOnline: false,
      status: 'Scheduled' as const,
    }
    const { rerender } = render(
      <AssignmentUploadForm {...baseProps} sessions={[session]} initialSessionId="session-1" />,
    )

    expect(screen.getByText(/31\/8\/99/)).toBeInTheDocument()

    rerender(
      <AssignmentUploadForm
        {...baseProps}
        selectedClassId="class-2"
        sessions={[]}
        initialSessionId={null}
      />,
    )

    await waitFor(() => {
      expect(screen.queryByText(/31\/8\/99/)).not.toBeInTheDocument()
    })
  })
})
