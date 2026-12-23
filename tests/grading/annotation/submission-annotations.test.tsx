import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useMultiAttachmentAnnotations } from '@/features/grading/hooks/useMultiAttachmentAnnotations'
import { usePersistedAnnotations } from '@/features/grading/hooks/usePersistedAnnotations'
import { useSubmissionAnnotations } from '@/features/grading/hooks/useSubmissionAnnotations'
import type { NoteAnnotation } from '@/features/grading/types/submissionAnnotation.types'

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: {
    getAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 0, layers: [] })),
    saveAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 1, layers: [] })),
  },
}))

const note = (id: string, text: string): NoteAnnotation => ({ id, type: 'note', x: 0.2, y: 0.2, text, color: '#4a3910' })

const context = {
  assignmentId: 'assignment-1',
  studentId: 'student-1',
  questionId: 'question-1',
  attachmentId: 'file-1',
  attemptId: 'attempt-1',
}

describe('document-level annotation history', () => {
  it('restores every PDF page after clearAll then undo', () => {
    const { result } = renderHook(() => useSubmissionAnnotations(context, 2))

    act(() => {
      result.current.edit(0, [note('n1', 'trang 1')])
      result.current.edit(1, [note('n2', 'trang 2')])
    })
    expect(result.current.hasAny).toBe(true)

    act(() => { result.current.clearAll() })
    expect(result.current.hasAny).toBe(false)
    expect(result.current.pages[0]).toEqual([])
    expect(result.current.pages[1]).toEqual([])

    act(() => { result.current.undo(0) })
    expect(result.current.pages[0]).toEqual([note('n1', 'trang 1')])
    expect(result.current.pages[1]).toEqual([note('n2', 'trang 2')])

    act(() => { result.current.redo(0) })
    expect(result.current.hasAny).toBe(false)
  })

  it('restores gallery images after clearAll then undo', () => {
    const { result } = renderHook(() => useMultiAttachmentAnnotations(context, [
      { attachmentId: 'img-1', kind: 'images', title: 'Ảnh 1', description: '', imageUrls: ['a.jpg'], pageCount: 1 },
      { attachmentId: 'img-2', kind: 'images', title: 'Ảnh 2', description: '', imageUrls: ['b.jpg'], pageCount: 1 },
    ], true))

    act(() => {
      result.current.edit('img-1', 0, [note('a', 'ảnh 1')])
      result.current.edit('img-2', 0, [note('b', 'ảnh 2')])
    })

    act(() => { result.current.clearAll() })
    expect(result.current.hasAny).toBe(false)

    act(() => { result.current.undo('img-1', 0) })
    expect(result.current.pagesOf('img-1')[0]).toEqual([note('a', 'ảnh 1')])
    expect(result.current.pagesOf('img-2')[0]).toEqual([note('b', 'ảnh 2')])
  })

  it('restores DOCX layers after clearAll then undo', () => {
    const { result } = renderHook(() => usePersistedAnnotations(context, ['img:abc', 'blocks']))

    act(() => {
      result.current.edit('blocks', [{ id: 'b1', type: 'block_note', blockIndex: 0, text: 'đoạn', color: '#4a3910' }])
      result.current.edit('img:abc', [note('i1', 'ảnh')])
    })

    act(() => { result.current.clearAll() })
    expect(result.current.hasAny).toBe(false)

    act(() => { result.current.undo() })
    expect(result.current.layers.blocks).toHaveLength(1)
    expect(result.current.layers['img:abc']).toEqual([note('i1', 'ảnh')])
  })
})
