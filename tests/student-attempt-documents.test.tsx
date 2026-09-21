import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AssignmentAttachmentPreview } from '@/shared/components/question-content/AssignmentAttachmentPreview'
import {
  assignmentDocumentFromAnchor,
  interceptAssignmentDocumentClick,
} from '@/shared/components/question-content/assignmentDocumentPreview'
import { mapAttemptQuestions } from '@/features/submissions/services/studentAttemptMapper'
import type { StudentAttemptResponse } from '@/features/submissions/types/studentAttemptApi.types'

describe('student attempt documents', () => {
  it('maps attempt figureUrls onto every question', () => {
    const response: StudentAttemptResponse = {
      attemptId: 'attempt-1',
      examId: 'exam-1',
      examTitle: 'Đề',
      startedAt: '2026-09-16T01:00:00Z',
      expiresAt: '2026-09-16T02:00:00Z',
      durationMinutes: 60,
      status: 'InProgress',
      figureUrls: {
        'fig_1.png': 'https://signed.example/fig_1.png',
        'notes.docx': 'https://signed.example/notes.docx',
      },
      questions: [{
        questionId: 'q1',
        orderIndex: 1,
        questionType: 'MCQ',
        content: 'Cho ![](fig_1.png) [file](notes.docx)',
        score: 1,
        choices: [{ optionId: 'a', content: 'A', orderIndex: 1 }],
      }],
      savedAnswers: [],
    }

    expect(mapAttemptQuestions(response)[0].figureUrls).toEqual(response.figureUrls)
  })

  it('resolves relative document chips through figureUrls instead of the attempt route', () => {
    const anchor = document.createElement('a')
    const filename = 'd804b0495b5143ed8705bd44e0893383.docx'
    anchor.setAttribute('href', filename)
    anchor.setAttribute('data-assignment-file', filename)
    anchor.className = 'assignment-file-chip is-docx'
    anchor.textContent = 'de.docx'
    document.body.append(anchor)

    const opened: Array<{ url: string; kind: string; title: string }> = []
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'target', { value: anchor })
    const intercepted = interceptAssignmentDocumentClick(
      event,
      (target) => opened.push(target),
      { [filename]: 'https://cdn.example/notes.docx' },
    )

    expect(intercepted).toBe(true)
    expect(event.defaultPrevented).toBe(true)
    expect(opened[0]).toMatchObject({
      kind: 'docx',
      title: 'de.docx',
      url: 'https://cdn.example/notes.docx',
    })
    expect(opened[0].url).not.toContain('/student/')
    expect(assignmentDocumentFromAnchor(anchor, { [filename]: 'https://cdn.example/notes.docx' })?.url)
      .toBe('https://cdn.example/notes.docx')
    anchor.remove()
  })

  it('resolves chips labeled with the original filename', () => {
    const anchor = document.createElement('a')
    anchor.setAttribute('href', 'Mathvn_2cot.pdf')
    anchor.className = 'assignment-file-chip is-pdf'
    anchor.textContent = 'Mathvn_2cot.pdf'
    document.body.append(anchor)
    const opened: Array<{ url: string; title: string }> = []
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'target', { value: anchor })
    interceptAssignmentDocumentClick(
      event,
      (target) => opened.push(target),
      {
        'd804b0495b5143ed8705bd44e0893383.pdf': 'https://cdn.example/guid.pdf',
        'Mathvn_2cot.pdf': 'https://cdn.example/guid.pdf',
      },
    )
    expect(opened[0]).toMatchObject({
      title: 'Mathvn_2cot.pdf',
      url: 'https://cdn.example/guid.pdf',
    })
    anchor.remove()
  })

  it('opens DOCX chips with a sibling PDF preview when ready', () => {
    const anchor = document.createElement('a')
    const filename = 'notes.docx'
    anchor.setAttribute('href', filename)
    anchor.className = 'assignment-file-chip is-docx'
    anchor.textContent = 'notes.docx'
    document.body.append(anchor)
    const opened: Array<{ url: string; previewUrl?: string | null; kind: string }> = []
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'target', { value: anchor })
    interceptAssignmentDocumentClick(
      event,
      (target) => opened.push(target),
      { [filename]: 'https://cdn.example/notes.docx' },
      { [filename]: 'https://cdn.example/notes.preview.pdf' },
    )
    expect(opened[0]).toMatchObject({
      kind: 'docx',
      url: 'https://cdn.example/notes.docx',
      previewUrl: 'https://cdn.example/notes.preview.pdf',
    })
    anchor.remove()
  })

  it('embeds a converted DOCX preview in the browser PDF viewer', () => {
    const { container } = render(
      <AssignmentAttachmentPreview
        target={{
          url: 'https://signed.example/notes.docx',
          previewUrl: 'https://signed.example/notes.preview.pdf',
          title: 'notes.docx',
          kind: 'docx',
        }}
        collapsed={false}
        onToggleCollapsed={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(screen.queryByText('Đang tạo bản xem PDF…')).not.toBeInTheDocument()
    expect(container.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('notes.preview.pdf'))
  })

  it('does not iframe a same-app document URL', () => {
    const { container } = render(
      <AssignmentAttachmentPreview
        target={{
          url: 'http://localhost:8081/student/assignments/exam/attempts/notes.docx',
          title: 'notes.docx',
          kind: 'docx',
        }}
        collapsed={false}
        onToggleCollapsed={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('Đang tạo bản xem PDF')
  })

  it('renders a dismissable document pane', () => {
    const onClose = vi.fn()
    const onToggle = vi.fn()
    render(
      <AssignmentAttachmentPreview
        target={{ url: 'https://signed.example/guide.pdf', title: 'guide.pdf', kind: 'pdf' }}
        collapsed={false}
        onToggleCollapsed={onToggle}
        onClose={onClose}
      />,
    )

    expect(screen.getByLabelText('Tài liệu đính kèm')).toBeInTheDocument()
    expect(screen.getByLabelText('Tài liệu đính kèm').querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('guide.pdf'))
    fireEvent.click(screen.getByLabelText('Đóng tài liệu'))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByLabelText('Ẩn tài liệu'))
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})
