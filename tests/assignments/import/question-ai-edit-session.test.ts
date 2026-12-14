import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  readAiEditSession,
  readAppliedFigure,
  writeAiEditSession,
  writeAppliedFigure,
} from '@/features/assignments/utils/questionAiEditSession'

describe('question AI edit session (survives a reload)', () => {
  afterEach(() => {
    window.sessionStorage.clear()
    vi.useRealTimers()
  })

  it('keeps the pending edit and prompt per question', () => {
    writeAiEditSession('job', 'q1', { editId: 'edit-1', prompt: 'Hình khó hơn', figure: null })
    expect(readAiEditSession('job', 'q1')).toEqual({ editId: 'edit-1', prompt: 'Hình khó hơn', figure: null })
    expect(readAiEditSession('job', 'q2')).toBeNull()
  })

  it('forgets an empty session', () => {
    writeAiEditSession('job', 'q1', { editId: 'edit-1', prompt: 'x' })
    writeAiEditSession('job', 'q1', { editId: null, prompt: '  ' })
    expect(readAiEditSession('job', 'q1')).toBeNull()
  })

  it('keeps the applied figure until its preview link expires', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'))
    writeAppliedFigure('job', 'q1', { previewUrl: 'https://s3/figure.svg', requested: true, savedAt: Date.now() })
    expect(readAppliedFigure('job', 'q1')?.requested).toBe(true)
    vi.setSystemTime(new Date('2026-12-13T10:40:00Z'))
    expect(readAppliedFigure('job', 'q1')).toBeNull()
  })
})
